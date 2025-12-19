import { Inject, Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { LadiPageWebhookJob } from "src/interfaces/queue-webhook/interfaces/ladi-page-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import {
  extractPhoneNumbersWithVariants,
  ensurePhoneNumberVariants,
  getLastPhoneFromVariants,
} from "src/common/helper/handle-phone-number.helper";
import { parseMessageTimeToISO } from "src/common/helper/date-time.helper";
import { LADI_PAGE_REPOSITORY_TOKEN } from "src/domains/ladi-page/domain/repositories/ladi-page.repository.interface";
import { ILadiPageRepository } from "src/domains/ladi-page/domain/repositories/ladi-page.repository.interface";
import { PrepareTelesalesTaskDataUseCase } from "src/domains/telesales/application/use-cases/prepare-telesales-task-data.usecase";
import { CreateNewTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-new-telesales-task.usecase";
import { ResolveUserPoolUseCase } from "src/domains/telesales/application/use-cases/resolve-user-pool.usecase";
import { GetWebhookLogByIdUseCase } from "src/domains/webhook/application/use-cases/get-webhook-log-by-id.usecase";
import { UpdateWebhookLogUseCase } from "src/domains/webhook/application/use-cases/update-webhook-log.usecase";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";

@Injectable()
export class LadiPageWebhookHandler implements IJobHandler<LadiPageWebhookJob> {
  private readonly logger = new Logger(LadiPageWebhookHandler.name);

  readonly key = JOBS.LADI_PAGE_WEBHOOK;

  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
    private readonly prepareTaskData: PrepareTelesalesTaskDataUseCase,
    private readonly createNewTask: CreateNewTelesalesTaskUseCase,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly getWebhookLogByIdUseCase: GetWebhookLogByIdUseCase,
    private readonly updateWebhookLogUseCase: UpdateWebhookLogUseCase,
  ) {}

  /**
   * Job handler xử lý LadiPage webhook
   * Flow xử lý:
   * 1. Tìm flowId từ link trong payload
   * 2. Extract phone numbers từ message và name
   * 3. Resolve userPool từ flowId
   * 4. Chuẩn bị và validate dữ liệu (phone, metadata, customer, existing task, order)
   * 5. Tạo task mới
   */
  async handle(job: Job<LadiPageWebhookJob>) {
    const { payload, webhookLogId } = job.data;
    const startTime = Date.now();
    this.logger.log(
      `Processing Ladi Page webhook - Log ID: ${webhookLogId || "N/A"}`,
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

    // Khởi tạo metadata object
    const executorMetadata: Record<string, any> = {
      startTime,
      webhookLogId,
      provider: "ladi_page",
    };

    try {
      // ============================================
      // STEP 1: TÌM FLOWID TỪ LINK
      // ============================================
      const link = payload.link || payload.url_page;
      if (!link) {
        throw new Error("Link is required in LadiPage webhook payload");
      }

      const ladiPage = await this.ladiPageRepository.findActiveByLink(link);
      if (!ladiPage || !ladiPage.flowId) {
        this.logger.warn(
          `No active LadiPage found for link: ${link} or flowId is missing`,
        );
        executorMetadata.endTime = Date.now();
        executorMetadata.duration = executorMetadata.endTime - startTime;
        executorMetadata.success = false;
        executorMetadata.error =
          "No active LadiPage found for link or flowId is missing";
        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          executorMetadata,
        );
        return {
          ok: true,
          result: {
            success: false,
            error: "No active LadiPage found for link or flowId is missing",
          },
        };
      }

      const flowId = ladiPage.flowId;
      executorMetadata.ladiPage = {
        link,
        flowId,
        ladiPageId: ladiPage.id,
      };

      // ============================================
      // STEP 2: EXTRACT PHONE NUMBERS
      // ============================================
      // Extract phone từ message và name
      const messageText = payload.message || "";
      const nameText = payload.name || "";
      const phoneText = payload.phone || "";
      const combinedText = `${nameText} ${messageText} ${phoneText}`.trim();

      const phoneExtraction = extractPhoneNumbersWithVariants(combinedText);
      const extractedPhones = ensurePhoneNumberVariants(
        phoneExtraction.variants,
      );

      if (extractedPhones.length === 0) {
        this.logger.warn(
          `No phone numbers extracted from LadiPage webhook payload`,
        );
        executorMetadata.endTime = Date.now();
        executorMetadata.duration = executorMetadata.endTime - startTime;
        executorMetadata.success = false;
        executorMetadata.error = "No phone numbers extracted";
        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          executorMetadata,
        );
        return {
          ok: true,
          result: {
            success: false,
            error: "No phone numbers extracted from payload",
          },
        };
      }

      const lastPhone = getLastPhoneFromVariants(extractedPhones);
      const allPhones = extractedPhones;

      executorMetadata.phoneExtraction = {
        extractedCount: extractedPhones.length,
        lastPhone,
      };

      // ============================================
      // STEP 3: RESOLVE USER POOL TỪ FLOWID
      // ============================================
      // Resolve userPool từ flowId (không có channelId)
      const userPool = await this.resolveUserPool.execute({
        flowId,
        isExistingCustomer: false, // Sẽ được update sau khi tìm customer
      });

      if (!userPool || !userPool.flow) {
        this.logger.warn(`No user pool found for flowId: ${flowId}`);
        executorMetadata.endTime = Date.now();
        executorMetadata.duration = executorMetadata.endTime - startTime;
        executorMetadata.success = false;
        executorMetadata.error = "No user pool found for flowId";
        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          executorMetadata,
        );
        return {
          ok: true,
          result: {
            success: false,
            error: "No user pool found for flowId",
          },
        };
      }

      executorMetadata.userPool = {
        flowId: userPool.flow.id,
        flowName: userPool.flow.name,
        targetUserIdsCount: userPool.targetUserIds?.length || 0,
      };

      // ============================================
      // STEP 4: CHUẨN BỊ VÀ VALIDATE DỮ LIỆU
      // ============================================
      // Prepare task data (không có conversationId, channelId, psid)
      const preparedData = await this.prepareTaskData.execute({
        allPhoneNumbers: allPhones,
        newPhoneNumbers: extractedPhones,
        sourceType: TelesalesTaskSourceType.LADI_PAGE,
        metadata: {
          senderName: payload.name,
          text: payload.message,
          messageId: payload.message_id,
          receivedAt: parseMessageTimeToISO(payload.message_time),
          providerId: ladiPage.id,
          providerName: ladiPage.name,
          eventId: payload.event_id,
          messageTime: payload.message_time,
        } as any,
      });

      const {
        lastPhone: preparedLastPhone,
        allPhones: preparedAllPhones,
        senderName,
        customer,
        isOldCustomer,
        existingTask,
        preferredAssignedUserId,
        duplicatePhoneSameChannel,
        duplicatePhoneDifferentChannel,
        duplicatePhoneSameFlow,
        duplicatePhoneDifferentFlow,
        hasOrder,
      } = preparedData;

      // Update userPool với isExistingCustomer chính xác
      const updatedUserPool = await this.resolveUserPool.execute({
        flowId,
        isExistingCustomer: !!customer,
      });

      if (!updatedUserPool || !updatedUserPool.flow) {
        throw new Error(
          "Failed to resolve user pool with customer information",
        );
      }

      // Log thông tin prepared data vào metadata
      executorMetadata.preparedData = {
        lastPhone: preparedLastPhone,
        allPhones: preparedAllPhones,
        senderName,
        customerId: customer?.id,
        customerName: customer?.name,
        isOldCustomer,
        existingTaskId: existingTask?.id,
        existingTaskStatusId: existingTask?.statusId,
        existingTaskAssignedUserId: existingTask?.assignedUserId,
        flowId: updatedUserPool.flow.id,
        flowName: updatedUserPool.flow.name,
        preferredAssignedUserId,
        duplicatePhoneSameChannel,
        duplicatePhoneDifferentChannel,
        duplicatePhoneSameFlow,
        duplicatePhoneDifferentFlow,
        hasOrder,
        userPool: {
          targetUserIds: updatedUserPool.targetUserIds || [],
          targetUserIdsCount: updatedUserPool.targetUserIds?.length || 0,
          roundRobinKey: updatedUserPool.roundRobinKey || null,
          eligibleGroupIds: updatedUserPool.eligibleGroupIds || [],
          initialStatusResult: updatedUserPool.initialStatusResult
            ? {
                statusId: updatedUserPool.initialStatusResult.statusId,
                groupTypes:
                  updatedUserPool.initialStatusResult.groupTypes || [],
              }
            : null,
        },
      };

      // Merge metadata
      const mergedMetadata = {
        ...existingTask?.metadata,
        senderName: payload.name,
        text: payload.message,
        messageId: payload.message_id,
        receivedAt: parseMessageTimeToISO(payload.message_time),
        duplicatePhoneSameChannel,
        duplicatePhoneDifferentChannel,
        duplicatePhoneSameFlow,
        duplicatePhoneDifferentFlow,
        providerId: ladiPage.id,
        providerName: ladiPage.name,
        hasOrder,
      };

      // ============================================
      // STEP 5: TẠO TASK MỚI
      // ============================================
      // LadiPage webhook luôn tạo task mới, không update existing task

      const task = await this.createNewTask.execute({
        lastPhone: preparedLastPhone,
        allPhones: preparedAllPhones,
        senderName,
        customerId: customer?.id,
        isOldCustomer,
        sourceType: TelesalesTaskSourceType.LADI_PAGE,
        metadata: mergedMetadata,
        userPool: updatedUserPool,
        preferredAssignedUserId,
        adsUserId: ladiPage.userId,
      });

      if (!task) {
        this.logger.log(
          `Không có task được tạo cho LadiPage link ${link}, phone ${preparedLastPhone}`,
        );

        executorMetadata.endTime = Date.now();
        executorMetadata.duration = executorMetadata.endTime - startTime;
        executorMetadata.success = false;
        executorMetadata.action = "created";
        executorMetadata.taskId = null;
        executorMetadata.error =
          "Task không được tạo (không có user pool hoặc điều kiện không thỏa mãn)";
        executorMetadata.result = {
          taskId: null,
          phone: preparedLastPhone,
          phones: preparedAllPhones,
        };

        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          executorMetadata,
        );

        return {
          ok: true,
          result: {
            success: false,
            taskId: null,
            action: "created",
            metadata: {
              phone: preparedLastPhone,
              phones: preparedAllPhones,
              webhookLogId,
            },
          },
        };
      }

      this.logger.log(
        `Created telesale task ${task.id} for LadiPage link ${link}, phone ${preparedLastPhone}${task.assignedUserId ? `, assigned to user ${task.assignedUserId}` : ", no assigned user"}`,
      );

      executorMetadata.endTime = Date.now();
      executorMetadata.duration = executorMetadata.endTime - startTime;
      executorMetadata.success = true;
      executorMetadata.action = "created";
      executorMetadata.taskId = task.id;
      executorMetadata.taskAssignedUserId = task.assignedUserId;
      executorMetadata.result = {
        taskId: task.id,
        phone: preparedLastPhone,
        phones: preparedAllPhones,
        assignedUserId: task.assignedUserId,
      };

      await this.updateWebhookLogMetadata(
        webhookLogId,
        webhookLog,
        executorMetadata,
      );

      return {
        ok: true,
        result: {
          success: true,
          taskId: task.id,
          action: "created",
          metadata: {
            phone: preparedLastPhone,
            phones: preparedAllPhones,
            webhookLogId,
          },
        },
      };
    } catch (error: any) {
      this.logger.error(
        `LadiPage webhook job error - ${error.message}`,
        error.stack,
      );

      executorMetadata.endTime = Date.now();
      executorMetadata.duration = executorMetadata.endTime - startTime;
      executorMetadata.success = false;
      executorMetadata.error = true;
      executorMetadata.errorMessage = error.message;
      executorMetadata.errorStack = error.stack;

      await this.updateWebhookLogMetadata(
        webhookLogId,
        webhookLog,
        executorMetadata,
      );

      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
          webhookLogId,
        },
      };
    }
  }

  /**
   * Helper method để update webhook log metadata
   */
  private async updateWebhookLogMetadata(
    webhookLogId: string | undefined,
    webhookLog: any,
    executorMetadata: Record<string, any>,
  ): Promise<void> {
    if (!webhookLogId) {
      return;
    }

    try {
      const currentMetadata = webhookLog?.metadata || {
        events: [],
        descriptions: [],
        isError: false,
        errors: [],
        executorMetadata: {},
      };

      if (!currentMetadata.executorMetadata) {
        currentMetadata.executorMetadata = {};
      }

      currentMetadata.executorMetadata["ladi-page-webhook"] = executorMetadata;
      currentMetadata.events.push("handle_task");

      await this.updateWebhookLogUseCase.execute(webhookLogId, {
        event: "handle_task",
        metadata: currentMetadata,
      });
    } catch (error: any) {
      this.logger.warn(
        `Failed to update webhook log metadata: ${error.message}`,
      );
    }
  }
}
