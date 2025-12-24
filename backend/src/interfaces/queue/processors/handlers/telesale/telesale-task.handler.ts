import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { TelesaleTaskJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { PrepareTelesalesTaskDataUseCase } from "src/domains/telesales/application/use-cases/prepare-telesales-task-data.usecase";
import { UpdateExistingTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/update-existing-telesales-task.usecase";
import { CreateNewTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-new-telesales-task.usecase";
import { GetWebhookLogByIdUseCase } from "src/domains/webhook/application/use-cases/get-webhook-log-by-id.usecase";
import { UpdateWebhookLogUseCase } from "src/domains/webhook/application/use-cases/update-webhook-log.usecase";
import { CheckBlacklistPhonesUseCase } from "src/domains/blacklist/application/use-cases/check-blacklist-phones.usecase";

@Injectable()
export class TelesaleTaskHandler implements IJobHandler<TelesaleTaskJob> {
  private readonly logger = new Logger(TelesaleTaskHandler.name);

  readonly key = JOBS.TELESALE_TASK;

  constructor(
    private readonly prepareTaskData: PrepareTelesalesTaskDataUseCase,
    private readonly updateExistingTask: UpdateExistingTelesalesTaskUseCase,
    private readonly createNewTask: CreateNewTelesalesTaskUseCase,
    private readonly getWebhookLogByIdUseCase: GetWebhookLogByIdUseCase,
    private readonly updateWebhookLogUseCase: UpdateWebhookLogUseCase,
    private readonly checkBlacklistPhones: CheckBlacklistPhonesUseCase,
  ) {}

  /**
   * Job handler xử lý telesale task từ queue
   *
   * Flow xử lý:
   * 1. Chuẩn bị và validate dữ liệu (phone, metadata, customer, existing task, flow)
   * 2. Nếu có existing task và hợp lệ -> Update task
   * 3. Nếu không có existing task -> Tạo task mới
   */
  async handle(job: Job<TelesaleTaskJob>) {
    const { data } = job;
    const { webhookLogId } = data;
    const startTime = Date.now();
    this.logger.log(
      `Telesale task job started for webhook log ${webhookLogId}`,
    );
    // Lấy webhook log trước khi xử lý để merge metadata sau
    let webhookLog: any = null;
    if (webhookLogId) {
      try {
        webhookLog = await this.getWebhookLogByIdUseCase.execute(webhookLogId);
      } catch (error: any) {
        this.logger.warn(
          `Failed to get webhook log ${webhookLogId}: ${error.message}`,
        );
      }
    }

    // Khởi tạo metadata object cho telesales-executor
    const telesalesExecutorMetadata: Record<string, any> = {
      startTime,
      webhookLogId,
      jobData: {
        allPhoneNumbers: data.allPhoneNumbers,
        newPhoneNumbers: data.newPhoneNumbers,
        sourceType: data.sourceType,
        metadata: data.metadata,
      },
    };

    try {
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

      // ============================================
      // CHECK BLACKLIST
      // ============================================
      const isBlacklisted = await this.checkBlacklistPhones.execute(allPhones);

      if (isBlacklisted) {
        this.logger.warn(
          `Phone numbers are in blacklist, skipping task processing for conversation ${conversationId || psid}`,
        );
        telesalesExecutorMetadata.endTime = Date.now();
        telesalesExecutorMetadata.duration =
          telesalesExecutorMetadata.endTime - startTime;
        telesalesExecutorMetadata.success = false;
        telesalesExecutorMetadata.error = "Phone numbers are in blacklist";
        telesalesExecutorMetadata.blacklisted = true;
        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          telesalesExecutorMetadata,
        );
        return {
          ok: true,
          result: {
            success: false,
            error: "Phone numbers are in blacklist",
            blacklisted: true,
          },
        };
      }

      // Log thông tin prepared data vào metadata
      telesalesExecutorMetadata.preparedData = {
        lastPhone,
        allPhones,
        senderName,
        conversationId,
        psid,
        customerId: customer?.id,
        customerName: customer?.name,
        isOldCustomer,
        existingTaskId: existingTask?.id,
        existingTaskStatusId: existingTask?.statusId,
        existingTaskAssignedUserId: existingTask?.assignedUserId,
        flowId: userPool?.flow?.id,
        flowName: userPool?.flow?.name,
        preferredAssignedUserId,
        duplicatePhoneSameChannel,
        duplicatePhoneDifferentChannel,
        duplicatePhoneSameFlow,
        duplicatePhoneDifferentFlow,
        hasOrder,
        userPool: {
          targetUserIds: userPool?.targetUserIds || [],
          targetUserIdsCount: userPool?.targetUserIds?.length || 0,
          roundRobinKey: userPool?.roundRobinKey || null,
          eligibleGroupIds: userPool?.eligibleGroupIds || [],
          initialStatusResult: userPool?.initialStatusResult
            ? {
                statusId: userPool.initialStatusResult.statusId,
                groupTypes: userPool.initialStatusResult.groupTypes || [],
              }
            : null,
        },
      };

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

        // Log kết quả update vào metadata
        telesalesExecutorMetadata.endTime = Date.now();
        telesalesExecutorMetadata.duration =
          telesalesExecutorMetadata.endTime - startTime;
        telesalesExecutorMetadata.success = true;
        telesalesExecutorMetadata.action = "updated";
        telesalesExecutorMetadata.taskId = updatedTask.id;
        telesalesExecutorMetadata.result = {
          taskId: updatedTask.id,
          phone: lastPhone,
          phones: allPhones,
        };

        // Update webhook log với metadata
        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          telesalesExecutorMetadata,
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
              webhookLogId,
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

          // Log kết quả không tạo được task vào metadata
          telesalesExecutorMetadata.endTime = Date.now();
          telesalesExecutorMetadata.duration =
            telesalesExecutorMetadata.endTime - startTime;
          telesalesExecutorMetadata.success = false;
          telesalesExecutorMetadata.action = "created";
          telesalesExecutorMetadata.taskId = null;
          telesalesExecutorMetadata.error =
            "Task không được tạo (không có user pool hoặc điều kiện không thỏa mãn)";
          telesalesExecutorMetadata.result = {
            taskId: null,
            phone: lastPhone,
            phones: allPhones,
          };

          // Update webhook log với metadata
          await this.updateWebhookLogMetadata(
            webhookLogId,
            webhookLog,
            telesalesExecutorMetadata,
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
                webhookLogId,
              },
            },
          };
        }

        this.logger.log(
          `Created telesale task ${task.id} for conversation ${conversationId || psid}, phone ${lastPhone}${task.assignedUserId ? `, assigned to user ${task.assignedUserId}` : ", no assigned user"}`,
        );

        // Log kết quả tạo task thành công vào metadata
        telesalesExecutorMetadata.endTime = Date.now();
        telesalesExecutorMetadata.duration =
          telesalesExecutorMetadata.endTime - startTime;
        telesalesExecutorMetadata.success = true;
        telesalesExecutorMetadata.action = "created";
        telesalesExecutorMetadata.taskId = task.id;
        telesalesExecutorMetadata.taskAssignedUserId = task.assignedUserId;
        telesalesExecutorMetadata.result = {
          taskId: task.id,
          phone: lastPhone,
          phones: allPhones,
          assignedUserId: task.assignedUserId,
        };

        // Update webhook log với metadata
        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          telesalesExecutorMetadata,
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
              webhookLogId,
            },
          },
        };
      }
    } catch (error: any) {
      this.logger.error(
        `Telesale task job error - ${error.message}`,
        error.stack,
      );

      // Log lỗi vào metadata
      telesalesExecutorMetadata.endTime = Date.now();
      telesalesExecutorMetadata.duration =
        telesalesExecutorMetadata.endTime - startTime;
      telesalesExecutorMetadata.success = false;
      telesalesExecutorMetadata.error = true;
      telesalesExecutorMetadata.errorMessage = error.message;
      telesalesExecutorMetadata.errorStack = error.stack;

      // Update webhook log với metadata lỗi
      await this.updateWebhookLogMetadata(
        webhookLogId,
        webhookLog,
        telesalesExecutorMetadata,
      );

      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
          webhookLogId: data.webhookLogId,
        },
      };
    }
  }

  /**
   * Helper method để update webhook log metadata
   * Merge metadata hiện có với telesales-executor metadata
   */
  private async updateWebhookLogMetadata(
    webhookLogId: string | undefined,
    webhookLog: any,
    telesalesExecutorMetadata: Record<string, any>,
  ): Promise<void> {
    if (!webhookLogId) {
      return;
    }

    try {
      // Lấy metadata hiện tại từ webhook log
      const currentMetadata = webhookLog?.metadata || {
        events: [],
        descriptions: [],
        isError: false,
        errors: [],
        executorMetadata: {},
      };

      // Đảm bảo executorMetadata là object
      if (!currentMetadata.executorMetadata) {
        currentMetadata.executorMetadata = {};
      }

      // Thêm telesales-executor metadata vào executorMetadata
      currentMetadata.executorMetadata["telesales-executor"] =
        telesalesExecutorMetadata;

      // Update webhook log
      await this.updateWebhookLogUseCase.execute(webhookLogId, {
        metadata: currentMetadata,
      });
    } catch (error: any) {
      this.logger.warn(
        `Failed to update webhook log metadata: ${error.message}`,
      );
      // Không throw error để không làm gián đoạn flow chính
    }
  }
}
