import { Inject, Injectable } from "@nestjs/common";
import {
  ensurePhoneNumberVariants,
  getLastPhoneFromVariants,
} from "src/common/helper/handle-phone-number.helper";
import { IOrderRepository } from "src/domains/orders/domain/repositories/order.repository.interface";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { PrepareTelesalesTaskDataDto } from "../dto/prepare-telesales-task-data.dto";
import { PreparedTelesalesTaskData } from "../dto/prepared-telesales-task-data.dto";
import { DetermineCustomerUseCase } from "./determine-customer.usecase";
import { DetermineTaskUseCase } from "./determine-task.usecase";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";

@Injectable()
export class PrepareTelesalesTaskDataUseCase {
  constructor(
    private readonly determineCustomer: DetermineCustomerUseCase,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly determineTaskUseCase: DetermineTaskUseCase,
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) { }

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
    // Sử dụng DetermineTaskUseCase để tìm existing task và metadata
    const { metadata, preferredAssignedUserId } =
      await this.determineTaskUseCase.execute({
        phone: lastPhone,
        flowId: userPool.flow?.id || null,
        conversationId: conversationId || null,
        channelId: channelId || null,
      });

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
