import { Injectable } from "@nestjs/common";
import {
  ensurePhoneNumberVariants,
  mergePhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { CheckAndReassignUserUseCase } from "./check-and-reassign-user.usecase";
import { CreateTelesalesTaskLogUseCase } from "./create-telesales-task-log.usecase";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { UpdateTelesalesTaskUseCase } from "./update-telesales-task.usecase";
import { UpdateExistingTaskDto } from "../dto/update-existing-task.dto";
import { UpdateTelesalesTaskDto } from "../dto/update-telesales-task.dto";

@Injectable()
export class UpdateExistingTelesalesTaskUseCase {
  constructor(
    private readonly updateTask: UpdateTelesalesTaskUseCase,
    private readonly createTaskLog: CreateTelesalesTaskLogUseCase,
    private readonly checkAndReassignUser: CheckAndReassignUserUseCase,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
  ) {}

  /**
   * Execute use case: Cập nhật task đã tồn tại
   */
  async execute(dto: UpdateExistingTaskDto): Promise<TelesalesTaskEntity> {
    const {
      existingTask,
      lastPhone,
      allPhones,
      senderName,
      isOldCustomer,
      isPendingInteraction,
      mergedMetadata,
      conversationId,
      psid,
      flowId,
    } = dto;

    // ============================================
    // 1. CHUẨN BỊ DỮ LIỆU PHONE
    // ============================================
    // Merge phones hiện có với phones mới
    const existingPhones = ensurePhoneNumberVariants(existingTask.phones);
    const mergedPhones = mergePhoneNumberVariants(existingPhones, allPhones);

    // ============================================
    // 2. RESOLVE USER POOL VÀ CHECK REASSIGN
    // ============================================
    // Resolve user pool với thông tin đầy đủ
    const resolvedUserPool = await this.resolveUserPool.execute({
      flowId: existingTask.flowId || undefined,
      isExistingCustomer: isOldCustomer,
      existingGroupUserId: existingTask.groupUserId || null,
    });

    // Check và reassign user nếu cần
    const reassignResult = await this.checkAndReassignUser.execute(
      existingTask.assignedUserId,
      existingTask.groupUserId || null,
      resolvedUserPool,
    );

    // ============================================
    // 3. CẬP NHẬT TASK
    // ============================================
    const updatePayload: UpdateTelesalesTaskDto = {
      phone: lastPhone,
      phones: mergedPhones,
      customerName: senderName || existingTask.customerName,
      assignedUserId: reassignResult.assignedUserId || null,
      groupUserId: reassignResult.groupUserId || undefined,
      isOldCustomer,
      metadata: mergedMetadata,
      isPendingInteraction:
        isPendingInteraction != undefined
          ? isPendingInteraction
          : existingTask.isPendingInteraction,
    };

    if (flowId !== undefined) {
      updatePayload.flowId = flowId;
    }

    const updatedTask = await this.updateTask.execute(
      existingTask.id,
      updatePayload,
      reassignResult.assignedUserId || undefined,
    );

    // ============================================
    // 4. GHI LOG CẬP NHẬT
    // ============================================
    try {
      const logDescription = reassignResult.shouldReassign
        ? `Task được cập nhật từ queue job. Phone: ${lastPhone}. Reassigned từ user ${reassignResult.previousUserId || "none"} sang user ${reassignResult.assignedUserId || "none"}`
        : `Task được cập nhật từ queue job. Phone: ${lastPhone}`;

      await this.createTaskLog.execute({
        taskId: updatedTask.id,
        activityType: TelesalesActivityType.UPDATED,
        userId: null,
        description: logDescription,
        metadata: {
          phone: lastPhone,
          conversationId: conversationId || null,
          psid: psid || null,
          reassigned: reassignResult.shouldReassign,
          previousUserId: reassignResult.previousUserId,
          newUserId: reassignResult.assignedUserId || null,
        },
      });
    } catch (error: any) {
      // Log error nhưng không throw để không ảnh hưởng đến việc update task
      console.error(
        `Failed to log task update for task ${updatedTask.id}: ${error.message}`,
        error.stack,
      );
    }

    return updatedTask;
  }
}
