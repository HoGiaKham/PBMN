import { Inject, Injectable } from "@nestjs/common";
import {
  ensurePhoneNumberVariants,
  getLastPhoneFromVariants,
} from "src/common/helper/handle-phone-number.helper";
import { IOrderRepository } from "src/domains/orders/domain/repositories/order.repository.interface";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { PrepareTelesalesTaskDataDto } from "../dto/prepare-telesales-task-data.dto";
import { PreparedTelesalesTaskData } from "../dto/prepared-telesales-task-data.dto";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { DetermineCustomerUseCase } from "./determine-customer.usecase";
import { FindFlowByChannelIdUseCase } from "src/domains/telesale-flow/application/use-cases/find-flow-by-channel-id.usecase";

@Injectable()
export class PrepareTelesalesTaskDataUseCase {
  constructor(
    private readonly determineCustomer: DetermineCustomerUseCase,
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly findFlowByChannelIdUseCase: FindFlowByChannelIdUseCase,

    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) { }

  /**
   * Helper function để check xem có số phone nào trùng giữa 2 mảng phones
   * @param phones1 Mảng phones thứ nhất
   * @param phones2 Mảng phones thứ hai
   * @returns true nếu có ít nhất 1 số trùng, false nếu không có
   */
  private checkPhoneMatch(
    phones1: any[] | undefined | null,
    phones2: any[] | undefined | null,
  ): boolean {
    if (!phones1 || !phones2 || phones1.length === 0 || phones2.length === 0) {
      return false;
    }

    // So sánh từng số trong phones1 với phones2
    for (const phone1 of phones1) {
      for (const phone2 of phones2) {
        // So sánh theo thứ tự ưu tiên: national, international, raw
        if (
          (phone1.national &&
            phone2.national &&
            phone1.national === phone2.national) ||
          (phone1.international &&
            phone2.international &&
            phone1.international === phone2.international) ||
          (phone1.raw && phone2.raw && phone1.raw === phone2.raw)
        ) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Execute use case: Chuẩn bị và validate tất cả dữ liệu cần thiết cho việc xử lý task
   */
  async execute(
    dto: PrepareTelesalesTaskDataDto,
  ): Promise<PreparedTelesalesTaskData> {
    // ============================================
    // 1. CHUẨN BỊ DỮ LIỆU PHONE VÀ METADATA
    // ============================================
    // Đảm bảo allPhoneNumbers và newPhoneNumbers có đầy đủ thông tin
    const allPhones = ensurePhoneNumberVariants(dto.allPhoneNumbers);
    const extractedPhones = ensurePhoneNumberVariants(dto.newPhoneNumbers);

    // Validate: Phải có ít nhất 1 số điện thoại được trích xuất
    if (extractedPhones.length === 0) {
      throw new Error("No phone numbers extracted from message text");
    }

    // Lấy số điện thoại cuối cùng (ưu tiên national, sau đó international, cuối cùng là raw)
    const lastPhone = getLastPhoneFromVariants(extractedPhones);

    // Extract các field từ metadata
    const senderName = dto.metadata?.senderName;
    const conversationId = dto.metadata?.conversationId || undefined;
    const channelId = dto.metadata?.channelId || undefined;
    const psid = dto.metadata?.psid || undefined;
    // const providerId = dto.metadata?.providerId || undefined;
    const pageId = (dto.metadata as any)?.pageId || undefined;

    // ============================================
    // 2. TÌM VÀ VALIDATE CUSTOMER
    // ============================================
    // Tìm customer theo phones, psid, hoặc conversationId

    const { customer, hasDeliveredOrder } =
      await this.determineCustomer.execute({
        phones: allPhones,
        psid,
        pageId,
        conversationId,
        channelId,
      });

    // ============================================
    // 2. RESOLVE FLOW VÀ USER POOL TỪ CHANNEL ID
    // ============================================
    // Gọi flow service để lấy flow và user pool từ channelId
    // Resolve sau khi đã có thông tin customer để có isExistingCustomer chính xác
    const userPool = await this.resolveUserPool.execute({
      channelId,
      isExistingCustomer: hasDeliveredOrder,
    });

    // ============================================
    // 3. CHECK CUSTOMER CÓ ORDER HAY KHÔNG
    // ============================================
    // Check xem customer có order hay không dựa trên phones HOẶC conversationId
    // Chuyển đổi allPhones sang format cho orderRepository
    const orderPhones = allPhones.map((p) => ({
      international: p.international,
      national: p.national,
      raw: p.raw,
    }));

    const hasOrder = await this.orderRepository.hasOrderByPhonesOrConversationId(
      orderPhones,
      conversationId,
    );

    // ============================================
    // 5. TÌM VÀ VALIDATE EXISTING TASK
    // ============================================
    // Tìm task đã tồn tại cho conversation/user này (bao gồm cả task đã complete)
    // Tìm theo conversationId, psid, hoặc phones
    const phoneArray = extractedPhones?.map((p) => ({
      international: p.international,
      national: p.national,
      raw: p.raw,
    }));

    // Existing task sẽ tìm theo 2 thứ riêng biệt: conversationId hoặc phones
    // 1. Với trường hợp conversation (Nếu trùng conversationId thì có nghĩa là trùng cả psid và channelId)
    // 1.1. Trùng conversationId thì ta chỉ update task với các field mới ví dụ: phones
    // 1.2. Trùng conversationId nhưng task cũ đã được đánh dấu complete thì tạo task mới
    // 2. Với trường hợp tìm được phones thì sẽ xét xem có trùng channelId không
    // 2.1. Trùng phones khác page thì tạo 1 tác nghiệp mới
    // 2.2. Trùng số khác page thì sẽ có preferredAssignedUserId về cùng 1 người trong trường hợp người đó không có trong targetUserIds thì sẽ roundRobinAssign
    // 2.3. Khác số khác page thì tạo 1 tác nghiệp mới không liên quan (trong trường hợp không có cả conversationId)
    let existingTask: TelesalesTaskEntity | null = null;

    // Cần check 3 thứ: trùng số 1 page, trùng số khác page, trùng số khác flow

    const metadata = {
      duplicatePhoneSameChannel: false,
      duplicatePhoneDifferentChannel: false,
      duplicatePhoneSameFlow: false,
      duplicatePhoneDifferentFlow: false,
    };

    // Check conversation và phones đồng thời
    const [existingTaskConversation, existingTaskPhones] = await Promise.all([
      this.taskRepository.findByConversationId(conversationId, userPool.flow?.id),
      this.taskRepository.findByPhones(phoneArray, userPool.flow?.id),
    ]);

    // Ưu tiên check theo conversation trước vì nó chung 1 page
    if (existingTaskConversation) {
      existingTask = existingTaskConversation;

      // Nếu có conversation, check xem có trùng số phone không
      // Conversation luôn cùng channel nên nếu có trùng số thì đánh duplicatePhoneSameChannel
      const hasPhoneMatch = this.checkPhoneMatch(
        existingTaskConversation.phones,
        phoneArray,
      );

      if (hasPhoneMatch) {
        metadata.duplicatePhoneSameChannel = true;

        // Check flow
        if (existingTaskConversation.flowId === userPool.flow?.id) {
          metadata.duplicatePhoneSameFlow = true;
        } else {
          metadata.duplicatePhoneDifferentFlow = true;
        }
      }
    } else if (existingTaskPhones) {
      // Nếu không có conversation, dùng existingTaskPhones
      existingTask = existingTaskPhones;
    }

    // Luôn check existingTaskPhones để set metadata (ngay cả khi có conversation)
    // Chỉ set true nếu chưa true (dùng OR để giữ giá trị true đã có)

    // ============================================
    // 5. Xác định tác nghiệp trùng số
    // ============================================
    if (existingTaskPhones) {
      if (existingTaskPhones.metadata?.channelId === channelId) {
        metadata.duplicatePhoneSameChannel =
          metadata.duplicatePhoneSameChannel || true;
      } else {
        metadata.duplicatePhoneDifferentChannel =
          metadata.duplicatePhoneDifferentChannel || true;
      }

      if (existingTaskPhones.flowId === userPool.flow?.id) {
        metadata.duplicatePhoneSameFlow =
          metadata.duplicatePhoneSameFlow || true;
      } else {
        metadata.duplicatePhoneDifferentFlow =
          metadata.duplicatePhoneDifferentFlow || true;
      }
    }

    const preferredAssignedUserId: string | null = existingTask?.assignedUserId || null;

    // Nếu tìm thấy task => Sẽ phân chia logic theo từng trường hợp để quyết định nên update task hay tạo task
    // Và trong vấn đề tạo task ta còn cần quyết định xem task nên assign cho người cũ hay roundRobinAssign cho người mới
    // if (existingTask) {
    //   preferredAssignedUserId = existingTask.assignedUserId;

    // const existingMetadata = existingTask.metadata || {};
    // const normalize = (value?: string | null) =>
    //   value === undefined ? null : value;

    // // Kiểm tra xem existingTask có trùng page không => Nếu không thì sẽ tạo task mới nhưng assign cho người cũ
    // const hasIdentityMismatch =
    //   normalize(existingMetadata.psid) !== normalize(psid) ||
    //   normalize(existingMetadata.conversationId) !==
    //   normalize(conversationId) ||
    //   normalize(existingMetadata.channelId) !== normalize(channelId) ||
    //   normalize(existingMetadata.providerId) !== normalize(providerId);

    // // Validate: Nếu khác conversationId thì tạo task mới
    // if (hasIdentityMismatch) {
    //   existingTask = null; // Coi như không có task, sẽ tạo mới
    // }

    // // Validate: Nếu khác statusId thì tạo task mới
    // if (
    //   existingTask &&
    //   existingTask.statusId !== userPool.initialStatusResult?.statusId
    // ) {
    //   existingTask = null; // Coi như không có task, sẽ tạo mới
    // }

    // // Validate: Nếu existingTask có customerId khác với customer tìm được, coi như không có task
    // if (
    //   existingTask &&
    //   customer &&
    //   existingTask.customerId &&
    //   existingTask.customerId !== customer.id
    // ) {
    //   existingTask = null; // Coi như không có task, sẽ tạo mới
    // }

    // // Validate: Nếu task đã hoàn tất (isComplete = true), tạo task mới thay vì update
    // if (existingTask && existingTask.isComplete) {
    //   existingTask = null; // Coi như không có task, sẽ tạo mới
    // }

    // // Validate: Nếu task đã tương tác (isPendingInteraction = false), tạo task mới thay vì update
    // if (existingTask && !existingTask.isPendingInteraction) {
    //   existingTask = null; // Coi như không có task, sẽ tạo mới
    // }

    // // Validate: Nếu task đã tồn tại nhưng không có flowId, không thể update task
    // if (existingTask && !existingTask.flowId) {
    //   existingTask = null; // Coi như không có task, sẽ tạo mới
    // }
    // }

    // existingTask = null;

    // Nếu có conversation trùng nghĩa là người này và page không phải nhắn tin lần đầu.
    // if (!existingTask && existingTaskConversation) {
    //   duplicatePhone = existingTaskConversation.metadata?.channelId || null;
    // }

    return {
      allPhones,
      extractedPhones,
      lastPhone,
      senderName: senderName || undefined,
      conversationId,
      channelId,
      psid,
      pageId,
      customer,
      isOldCustomer: hasDeliveredOrder,
      existingTask: null,
      userPool,
      preferredAssignedUserId,
      hasOrder,
      ...metadata,
    };
  }
}
