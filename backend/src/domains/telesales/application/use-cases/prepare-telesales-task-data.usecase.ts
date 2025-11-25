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

@Injectable()
export class PrepareTelesalesTaskDataUseCase {
  constructor(
    private readonly customersService: CustomersService,
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
  ) { }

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
    let existingTask =
      await this.taskRepository.findByConversationIdOrPsidOrPhonesIncludeComplete(
        conversationId,
        psid,
        phoneArray,
      );
    let preferredAssignedUserId: string | null = null;

    if (existingTask) {
      const existingMetadata = existingTask.metadata || {};
      const normalize = (value?: string | null) =>
        value === undefined ? null : value;

      const hasIdentityMismatch =
        normalize(existingMetadata.psid) !== normalize(psid) ||
        normalize(existingMetadata.channelId) !== normalize(channelId) ||
        normalize(existingMetadata.providerId) !== normalize(providerId);

      if (hasIdentityMismatch) {
        preferredAssignedUserId = existingTask.assignedUserId || null;
        existingTask = null;
      }
    }

    // Validate: Nếu existingTask có customerId khác với customer tìm được, coi như không có task
    if (existingTask && customer) {
      if (existingTask.customerId && existingTask.customerId !== customer.id) {
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }
    }

    // Validate: Nếu task đã hoàn tất (isComplete = true), tạo task mới thay vì update
    if (existingTask && existingTask.isComplete) {
      existingTask = null; // Coi như không có task, sẽ tạo mới
    }

    // Validate: Nếu task đã tồn tại nhưng không có flowId, không thể update task
    if (existingTask && !existingTask.flowId) {
      existingTask = null;
    }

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
    };
  }
}

