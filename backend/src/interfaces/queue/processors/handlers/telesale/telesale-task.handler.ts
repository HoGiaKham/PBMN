import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { TelesaleTaskJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { PrepareTelesalesTaskDataUseCase } from "src/domains/telesales/application/use-cases/prepare-telesales-task-data.usecase";
import { UpdateExistingTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/update-existing-telesales-task.usecase";
import { CreateNewTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-new-telesales-task.usecase";

@Injectable()
export class TelesaleTaskHandler implements IJobHandler<TelesaleTaskJob> {
  private readonly logger = new Logger(TelesaleTaskHandler.name);

  readonly key = JOBS.TELESALE_TASK;

  constructor(
    private readonly prepareTaskData: PrepareTelesalesTaskDataUseCase,
    private readonly updateExistingTask: UpdateExistingTelesalesTaskUseCase,
    private readonly createNewTask: CreateNewTelesalesTaskUseCase,
  ) { }

  /**
   * Job handler xử lý telesale task từ queue
   * 
   * Flow xử lý:
   * 1. Chuẩn bị và validate dữ liệu (phone, metadata, customer, existing task, flow)
   * 2. Nếu có existing task và hợp lệ -> Update task
   * 3. Nếu không có existing task -> Tạo task mới
   */
  async handle(job: Job<TelesaleTaskJob>) {
    try {
      const { data } = job;
      this.logger.debug(`Telesale task job started: ${JSON.stringify(data)}`);

      // ============================================
      // STEP 1: CHUẨN BỊ VÀ VALIDATE DỮ LIỆU
      // ============================================
      // Use case này sẽ:
      // - Validate và chuẩn bị phone numbers
      // - Extract metadata (senderName, conversationId, channelId, psid, pageId)
      // - Resolve flow và user pool từ channelId
      // - Tìm và validate customer
      // - Tìm và validate existing task
      const preparedData = await this.prepareTaskData.execute({
        allPhoneNumbers: data.allPhoneNumbers,
        newPhoneNumbers: data.newPhoneNumbers,
        sourceType: data.sourceType,
        metadata: data.metadata,
      });

      const {
        lastPhone,
        allPhones,
        senderName,
        conversationId,
        psid,
        customer,
        isOldCustomer,
        existingTask,
        userPool,
        preferredAssignedUserId,
        duplicatePhoneSameChannel,
        duplicatePhoneDifferentChannel,
        duplicatePhoneSameFlow,
        duplicatePhoneDifferentFlow,
        hasOrder,
      } = preparedData;

      // Merge metadata từ existing task và job metadata
      const mergedMetadata = {
        ...existingTask?.metadata,
        ...data.metadata,
        duplicatePhoneSameChannel,
        duplicatePhoneDifferentChannel,
        duplicatePhoneSameFlow,
        duplicatePhoneDifferentFlow,
        hasOrder,
      };

      // ============================================
      // STEP 2: XỬ LÝ THEO TRƯỜNG HỢP
      // ============================================
      if (existingTask) {
        // ============================================
        // CASE A: UPDATE EXISTING TASK
        // ============================================
        this.logger.log(
          `Updating existing task ${existingTask.id} for conversation ${conversationId || psid}`,
        );

        const updatedTask = await this.updateExistingTask.execute({
          existingTask,
          lastPhone,
          allPhones,
          senderName,
          isOldCustomer,
          isPendingInteraction: true,
          mergedMetadata,
          conversationId,
          psid,
          flowId: userPool.flow?.id || null,
        });

        this.logger.log(
          `Updated telesale task ${updatedTask.id} for conversation ${conversationId || psid}, phone updated to ${lastPhone}`,
        );

        return {
          ok: true,
          result: {
            success: true,
            taskId: updatedTask.id,
            action: "updated",
            metadata: {
              phone: lastPhone,
              phones: allPhones,
            },
          },
        };
      } else {
        // ============================================
        // CASE B: TẠO TASK MỚI
        // ============================================
        this.logger.log(
          `Creating new task for conversation ${conversationId || psid}`,
        );

        const task = await this.createNewTask.execute({
          lastPhone,
          allPhones,
          senderName,
          customerId: customer?.id,
          isOldCustomer,
          sourceType: data.sourceType,
          metadata: mergedMetadata,
          userPool,
          preferredAssignedUserId,
        });

        if (!task) {
          this.logger.log(
            `Không có task được tạo cho ${conversationId || psid}, phone ${lastPhone}`,
          );

          return {
            ok: true,
            result: {
              success: false,
              taskId: null,
              action: "created",
              metadata: {
                phone: lastPhone,
                phones: allPhones,
              },
            },
          };
        }

        this.logger.log(
          `Created telesale task ${task.id} for conversation ${conversationId || psid}, phone ${lastPhone}${task.assignedUserId ? `, assigned to user ${task.assignedUserId}` : ", no assigned user"}`,
        );

        return {
          ok: true,
          result: {
            success: true,
            taskId: task.id,
            action: "created",
            metadata: {
              phone: lastPhone,
              phones: allPhones,
            },
          },
        };
      }
    } catch (error: any) {
      this.logger.error(
        `Telesale task job error - ${error.message}`,
        error.stack,
      );
      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
        },
      };
    }
  }
}
