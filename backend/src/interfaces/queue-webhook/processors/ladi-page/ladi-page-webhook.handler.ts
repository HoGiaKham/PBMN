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
import { TELESALES_FLOW_DATA_REPOSITORY_TOKEN } from "src/domains/telesales-flow-data/domain/repositories/telesales-flow-data.repository.interface";
import { ITelesalesFlowDataRepository } from "src/domains/telesales-flow-data/domain/repositories/telesales-flow-data.repository.interface";
import { PrepareTelesalesTaskDataUseCase } from "src/domains/telesales/application/use-cases/prepare-telesales-task-data.usecase";
import { CreateNewTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-new-telesales-task.usecase";
import { ResolveUserPoolUseCase } from "src/domains/telesales/application/use-cases/resolve-user-pool.usecase";
import { GetWebhookLogByIdUseCase } from "src/domains/webhook/application/use-cases/get-webhook-log-by-id.usecase";
import { UpdateWebhookLogUseCase } from "src/domains/webhook/application/use-cases/update-webhook-log.usecase";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { CheckBlacklistPhonesUseCase } from "src/domains/blacklist/application/use-cases/check-blacklist-phones.usecase";

@Injectable()
export class LadiPageWebhookHandler implements IJobHandler<LadiPageWebhookJob> {
  private readonly logger = new Logger(LadiPageWebhookHandler.name);

  readonly key = JOBS.LADI_PAGE_WEBHOOK;

  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
    private readonly prepareTaskData: PrepareTelesalesTaskDataUseCase,
    private readonly createNewTask: CreateNewTelesalesTaskUseCase,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly getWebhookLogByIdUseCase: GetWebhookLogByIdUseCase,
    private readonly updateWebhookLogUseCase: UpdateWebhookLogUseCase,
    private readonly checkBlacklistPhones: CheckBlacklistPhonesUseCase,
  ) { }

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
      const link = this.removeQuery(payload.link || payload.url_page);
      if (!link) {
        throw new Error("Link is required in LadiPage webhook payload");
      }

      const telesalesFlowData = await this.telesalesFlowDataRepository.findActiveByLink(link);
      let flowId: string | null = null;

      if (telesalesFlowData && telesalesFlowData.flowId) {
        flowId = telesalesFlowData.flowId;
        executorMetadata.ladiPage = {
          link,
          flowId,
          telesalesFlowDataId: telesalesFlowData.id,
        };
      } else {
        this.logger.warn(
          `No active TelesalesFlowData (ladi-page) found for link: ${link} or flowId is missing. Will create task without flowId.`,
        );
        executorMetadata.ladiPage = {
          link,
          flowId: null,
          telesalesFlowDataId: null,
          warning: "No active TelesalesFlowData found, task will be created without flowId",
        };
      }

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

      // ============================================
      // CHECK BLACKLIST
      // ============================================
      const isBlacklisted = await this.checkBlacklistPhones.execute(
        extractedPhones,
      );

      if (isBlacklisted) {
        this.logger.warn(
          `Phone numbers are in blacklist, skipping task creation for LadiPage webhook`,
        );
        executorMetadata.endTime = Date.now();
        executorMetadata.duration = executorMetadata.endTime - startTime;
        executorMetadata.success = false;
        executorMetadata.error = "Phone numbers are in blacklist";
        executorMetadata.blacklisted = true;
        await this.updateWebhookLogMetadata(
          webhookLogId,
          webhookLog,
          executorMetadata,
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

      const lastPhone = getLastPhoneFromVariants(extractedPhones);
      const allPhones = extractedPhones;

      executorMetadata.phoneExtraction = {
        extractedCount: extractedPhones.length,
        lastPhone,
      };

      // ============================================
      // STEP 3: RESOLVE USER POOL TỪ FLOWID (nếu có)
      // ============================================
      // Resolve userPool từ flowId (không có channelId) - chỉ khi có flowId
      let userPool: any = null;
      if (flowId) {
        userPool = await this.resolveUserPool.execute({
          flowId,
          isExistingCustomer: false, // Sẽ được update sau khi tìm customer
        });

        if (userPool && userPool.flow) {
          executorMetadata.userPool = {
            flowId: userPool.flow.id,
            flowName: userPool.flow.name,
            targetUserIdsCount: userPool.targetUserIds?.length || 0,
          };
        } else {
          this.logger.warn(`No user pool found for flowId: ${flowId}. Will create task without userPool.`);
          executorMetadata.userPool = {
            flowId,
            warning: "No user pool found, task will be created without assignment",
          };
          userPool = null; // Set null để tạo task không có assignment
        }
      } else {
        this.logger.log(`No flowId provided. Will create task without flowId and userPool.`);
        executorMetadata.userPool = {
          warning: "No flowId, task will be created without assignment",
        };
      }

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
          providerId: telesalesFlowData ? telesalesFlowData.id : null,
          providerName: telesalesFlowData ? telesalesFlowData.name : null,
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

      // Update userPool với isExistingCustomer chính xác (chỉ khi có flowId)
      let updatedUserPool = userPool;
      if (flowId) {
        updatedUserPool = await this.resolveUserPool.execute({
          flowId,
          isExistingCustomer: !!customer,
        });

        if (!updatedUserPool || !updatedUserPool.flow) {
          this.logger.warn(
            `Failed to resolve user pool with customer information for flowId: ${flowId}. Will create task without userPool.`,
          );
          updatedUserPool = null;
        }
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
        flowId: updatedUserPool?.flow?.id || null,
        flowName: updatedUserPool?.flow?.name || null,
        preferredAssignedUserId,
        duplicatePhoneSameChannel,
        duplicatePhoneDifferentChannel,
        duplicatePhoneSameFlow,
        duplicatePhoneDifferentFlow,
        hasOrder,
        userPool: updatedUserPool
          ? {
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
          }
          : null,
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
        providerId: telesalesFlowData ? telesalesFlowData.id : null,
        providerName: telesalesFlowData ? telesalesFlowData.name : null,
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
        userPool: updatedUserPool || {
          targetUserIds: [],
          roundRobinKey: null,
          eligibleGroupIds: [],
          flow: null,
          initialStatusResult: null,
        },
        preferredAssignedUserId,
        adsUserId: telesalesFlowData?.userId,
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

  private removeQuery(url: string): string {
    const u = new URL(url);
    return u.origin + u.pathname;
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
