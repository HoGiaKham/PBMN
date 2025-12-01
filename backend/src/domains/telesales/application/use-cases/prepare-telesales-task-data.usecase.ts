import { Injectable, Inject } from "@nestjs/common";
import {
  ensurePhoneNumberVariants,
  getLastPhoneFromVariants,
} from "src/common/helper/handle-phone-number.helper";
import { CustomersService } from "src/domains/customers/customers.service";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { PrepareTelesalesTaskDataDto } from "../dto/prepare-telesales-task-data.dto";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { PreparedTelesalesTaskData } from "../dto/prepared-telesales-task-data.dto";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";

@Injectable()
export class PrepareTelesalesTaskDataUseCase {
  constructor(
    private readonly customersService: CustomersService,
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
  ) { }

  /**
   * Helper function để so sánh xem hai ngày có cùng ngày hay không (chỉ so sánh năm, tháng, ngày, không so sánh giờ)
   * @param date1 Ngày thứ nhất
   * @param date2 Ngày thứ hai
   * @returns true nếu cùng ngày, false nếu khác ngày
   */
  private isSameDate(date1: Date | string, date2: Date | string): boolean {
    const d1 = new Date(date1);
    const d2 = new Date(date2);

    const date1Only = new Date(
      d1.getFullYear(),
      d1.getMonth(),
      d1.getDate()
    );
    const date2Only = new Date(
      d2.getFullYear(),
      d2.getMonth(),
      d2.getDate()
    );

    return date1Only.getTime() === date2Only.getTime();
  }

  /**
   * Execute use case: Chuẩn bị và validate tất cả dữ liệu cần thiết cho việc xử lý task
   */
  async execute(dto: PrepareTelesalesTaskDataDto): Promise<PreparedTelesalesTaskData> {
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
    const providerId = dto.metadata?.providerId || undefined;
    const pageId = (dto.metadata as any)?.pageId || channelId || undefined;

    // ============================================
    // 2. TÌM VÀ VALIDATE CUSTOMER
    // ============================================
    // Tìm customer theo phones, psid, hoặc conversationId
    const { customer } =
      await this.customersService.findAndUpdateCustomerByPhonesOrPsidOrConversationId(
        allPhones,
        psid,
        pageId,
        conversationId,
      );

    const isExistingCustomer = !!customer;
    const isOldCustomer = !!customer;

    // ============================================
    // 3. RESOLVE FLOW VÀ USER POOL TỪ CHANNEL ID
    // ============================================
    // Gọi flow service để lấy flow và user pool từ channelId
    // Resolve sau khi đã có thông tin customer để có isExistingCustomer chính xác
    const userPool = await this.resolveUserPool.execute({
      channelId,
      isExistingCustomer,
    });

    // ============================================
    // 4. TÌM VÀ VALIDATE EXISTING TASK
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
    // 1.3. 
    // 2. Với trường hợp tìm được phones thì sẽ xét xem có trùng channelId không
    // 2.1. Trùng phones khác page thì tạo 1 tác nghiệp mới
    // 2.2. Trùng số khác page thì sẽ có preferredAssignedUserId về cùng 1 người trong trường hợp người đó không có trong targetUserIds thì sẽ roundRobinAssign
    // 2.3. Khác số khác page thì tạo 1 tác nghiệp mới không liên quan (trong trường hợp không có cả conversationId)
    // 2.4. 
    let existingTask: TelesalesTaskEntity | null = null;

    // Cần check 3 thứ: trùng số 1 page, trùng số khác page, trùng số khác flow
    let duplicatePhone: string | null = null;

    const existingTaskConversation = await this.taskRepository.findByConversationIdIncludeComplete(conversationId);
    if (existingTaskConversation) {
      existingTask = existingTaskConversation;
    } else {
      const existingTaskPhones = await this.taskRepository.findByPhonesIncludeComplete(phoneArray);
      existingTask = existingTaskPhones;
      if (existingTaskPhones?.metadata?.channelId !== channelId) {
        duplicatePhone = existingTaskPhones?.metadata?.channelId || null;
      }
    }


    let preferredAssignedUserId: string | null = null;

    // Nếu tìm thấy task => Sẽ phân chia logic theo từng trường hợp để quyết định nên update task hay tạo task
    // Và trong vấn đề tạo task ta còn cần quyết định xem task nên assign cho người cũ hay roundRobinAssign cho người mới
    if (existingTask) {
      preferredAssignedUserId = existingTask.assignedUserId || null;

      const existingMetadata = existingTask.metadata || {};
      const normalize = (value?: string | null) =>
        value === undefined ? null : value;

      // Kiểm tra xem existingTask có trùng page không => Nếu không thì sẽ tạo task mới nhưng assign cho người cũ
      const hasIdentityMismatch =
        normalize(existingMetadata.psid) !== normalize(psid) ||
        normalize(existingMetadata.conversationId) !== normalize(conversationId) ||
        normalize(existingMetadata.channelId) !== normalize(channelId) ||
        normalize(existingMetadata.providerId) !== normalize(providerId);

      // Validate: Nếu khác conversationId thì tạo task mới
      if (hasIdentityMismatch) {
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }

      // Validate: Nếu khác statusId thì tạo task mới
      if (existingTask && existingTask.statusId !== userPool.initialStatusResult?.statusId) {
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }

      // Validate: Nếu existingTask có customerId khác với customer tìm được, coi như không có task
      if (existingTask && customer && existingTask.customerId && existingTask.customerId !== customer.id) {
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }

      // Validate: Nếu task đã hoàn tất (isComplete = true), tạo task mới thay vì update
      if (existingTask && existingTask.isComplete) {
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }

      // Validate: Nếu task đã tồn tại nhưng không có flowId, không thể update task
      if (existingTask && !existingTask.flowId) {
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }

      // Validate: Nếu existingTask có ngày tạo khác với ngày hôm nay thì tạo task mới
      if (existingTask && !this.isSameDate(existingTask.createdAt, new Date())) {
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }
    }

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
      isExistingCustomer,
      isOldCustomer,
      existingTask,
      userPool,
      preferredAssignedUserId,
      duplicatePhone,
    };
  }
}

