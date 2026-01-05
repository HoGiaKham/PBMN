import { Inject, Injectable } from "@nestjs/common";
import {
  buildPhoneVariantsFromList
} from "src/common/helper/handle-phone-number.helper";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { DetermineTaskDto, DetermineTaskResult } from "../dto/determine-task.dto";

@Injectable()
export class DetermineTaskUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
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
   * Execute use case: Xác định existing task và metadata về duplicate
   */
  async execute(
    dto: DetermineTaskDto,
  ): Promise<DetermineTaskResult> {
    const { phone, flowId, conversationId, channelId } = dto;
    const finalFlowId = flowId || null;

    const metadata = {
      duplicatePhoneSameChannel: false,
      duplicatePhoneDifferentChannel: false,
      duplicatePhoneSameFlow: false,
      duplicatePhoneDifferentFlow: false,
    };

    // Chuẩn bị dữ liệu: tạo phoneArray từ dto.phone
    const phoneVariants = buildPhoneVariantsFromList([phone]);
    const phoneArray: Array<{ international: string; national: string; raw: string }> = phoneVariants.map((p) => ({
      international: p.international || "",
      national: p.national || "",
      raw: p.raw || p.international || p.national || "",
    }));

    // Check conversation và phones đồng thời - sử dụng repository như prepare-telesales-task-data
    // Cần có flowId để tìm existing task, sẽ dùng finalFlowId nếu có
    let existingTaskConversation: TelesalesTaskEntity | null = null;
    let existingTaskPhones: TelesalesTaskEntity | null = null;
    let existingTask: TelesalesTaskEntity | null = null;

    if (finalFlowId) {
      [existingTaskConversation, existingTaskPhones] = await Promise.all([
        this.taskRepository.findByConversationId(conversationId || undefined, finalFlowId),
        this.taskRepository.findByPhones(phoneArray, finalFlowId),
      ]);
    }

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

        // Check flow - sẽ cập nhật sau khi có userPool.flow
        if (existingTaskConversation.flowId === finalFlowId) {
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
    if (existingTaskPhones) {
      if (existingTaskPhones.metadata?.channelId === channelId) {
        metadata.duplicatePhoneSameChannel =
          metadata.duplicatePhoneSameChannel || true;
      } else {
        metadata.duplicatePhoneDifferentChannel =
          metadata.duplicatePhoneDifferentChannel || true;
      }

      if (existingTaskPhones.flowId === finalFlowId) {
        metadata.duplicatePhoneSameFlow =
          metadata.duplicatePhoneSameFlow || true;
      } else {
        metadata.duplicatePhoneDifferentFlow =
          metadata.duplicatePhoneDifferentFlow || true;
      }
    }

    const preferredAssignedUserId: string | null = existingTask?.assignedUserId || null;

    return {
      existingTask,
      metadata,
      preferredAssignedUserId,
    };
  }
}

