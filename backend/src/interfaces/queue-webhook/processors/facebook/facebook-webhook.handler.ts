import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { GetWebhookLogByIdUseCase } from "src/domains/webhook/application/use-cases/get-webhook-log-by-id.usecase";
import { UpdateWebhookLogUseCase } from "src/domains/webhook/application/use-cases/update-webhook-log.usecase";
import { FacebookWebhookJob } from "src/interfaces/queue-webhook/interfaces/facebook-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import {
  FACEBOOK_ACTIONS,
  JOBS,
} from "src/shared/value-objects/queue.constants";
import { FacebookActionExecutorRegistry } from "./facebook-actions/facebook-action-executor.registry";

@Injectable()
export class FacebookWebhookHandler implements IJobHandler<FacebookWebhookJob> {
  private readonly logger = new Logger(FacebookWebhookHandler.name);

  readonly key = JOBS.WEBHOOK_EVENT;

  constructor(
    private readonly executorRegistry: FacebookActionExecutorRegistry,
    private readonly getWebhookLogByIdUseCase: GetWebhookLogByIdUseCase,
    private readonly updateWebhookLogUseCase: UpdateWebhookLogUseCase,
  ) {}

  /**
   * Job handler
   */
  async handle(job: Job<FacebookWebhookJob>) {
    try {
      const { source, payload, webhookLogId } = job.data;

      const existingLog =
        await this.getWebhookLogByIdUseCase.execute(webhookLogId);
      if (!existingLog) {
        throw new Error(`Webhook log ${webhookLogId} not found`);
      }

      // Duyệt qua tất cả entry và xử lý trực tiếp
      return await this.processEntries(source, payload, webhookLogId);
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  /**
   * Xử lý một event type với executor pattern chung
   */
  private async processEventType(
    eventType: string,
    actionKey: string,
    executeParams: any,
    results: { success: number; failed: number },
    eventTypes: Set<string>,
    metadata: Record<string, any>,
    webhookLogId: string,
  ): Promise<void> {
    try {
      eventTypes.add(eventType);
      const executor = this.executorRegistry.get(actionKey);

      if (executor) {
        const result = await executor.execute(executeParams);

        // Merge metadata từ result vào metadata chung nếu có
        if (result.metadata) {
          // Tạo một key riêng cho metadata của event này để tránh conflict
          if (!metadata.executorMetadata) {
            metadata.executorMetadata = {};
          }
          metadata.executorMetadata[eventType] = result.metadata;
        }

        // Nếu result.success === false, treat như error
        if (result.success === false) {
          eventTypes.add(eventType);
          results.failed++;
          metadata.isError = true;

          // Thêm description vào metadata nếu có
          if (result.description) {
            metadata.descriptions.push({
              type: eventType,
              description: result.description,
              error: true,
            });
          }

          // Thêm vào errors array (result đã có isError: true và errors array)
          metadata.errors.push(...result.errors);
        } else {
          results.success++;

          // Thêm description vào metadata nếu có
          if (result.description) {
            metadata.descriptions.push({
              type: eventType,
              description: result.description,
            });
          }
        }
      } else {
        this.logger.error(`No executor found for ${eventType}`);
        results.failed++;
      }
    } catch (error) {
      this.logger.error(`Failed to process ${eventType}: ${error.message}`);
      eventTypes.add(eventType);
      results.failed++;
      // Đánh dấu có lỗi và thêm vào mảng errors
      metadata.isError = true;
      metadata.errors.push({
        type: eventType,
        message: error.message,
        stack: error.stack,
      });
      // Thêm error metadata vào executorMetadata nếu chưa có
      if (!metadata.executorMetadata) {
        metadata.executorMetadata = {};
      }
      metadata.executorMetadata[eventType] = {
        error: true,
        errorMessage: error.message,
        errorStack: error.stack,
        timestamp: Date.now(),
      };
      // Update webhook log với thông tin lỗi
      await this.updateWebhookLogError(webhookLogId, eventType, error.message);
    }
  }

  /**
   * Duyệt qua tất cả entry và xử lý trực tiếp
   * - Nếu entry có changes → xử lý changes (comment)
   * - Nếu entry có messaging → xử lý messaging (message, referral, delivery, etc.)
   */
  private async processEntries(
    source: string,
    payload: any,
    webhookLogId: string,
  ) {
    const commentResults = { success: 0, failed: 0 };
    const referralResults = { success: 0, failed: 0 };
    const messageResults = { success: 0, failed: 0 };
    const deliveryResults = { success: 0, failed: 0 };

    // Xác định baseEvent dựa trên payload.object
    let baseEvent = "facebook_unknown";
    switch (payload?.object) {
      case "page":
        baseEvent = "facebook_page";
        break;
      case "ad_account":
        baseEvent = "facebook_ad_account";
        break;
      default:
        break;
    }

    // Track event types và metadata
    const eventTypes = new Set<string>();
    const metadata: Record<string, any> = {
      events: [],
      descriptions: [],
      isError: false,
      errors: [],
    };

    // Xử lý từng entry
    if (payload.object === "page") {
      for (const entry of payload?.entry || []) {
        const id = entry.id;
        // Xử lý changes (comment)
        if (entry?.changes?.length) {
          for (const change of entry.changes) {
            if (change.field === "feed" && change.value?.item === "comment") {
              await this.processEventType(
                `${change.value?.item}_${change.value?.verb}`,
                FACEBOOK_ACTIONS.FACEBOOK_COMMENT,
                {
                  entryId: id,
                  change,
                  webhookLogId,
                },
                commentResults,
                eventTypes,
                metadata,
                webhookLogId,
              );
            } else if (
              change.field === "feed" &&
              change.value?.item === "reaction"
            ) {
              eventTypes.add(`${change.value?.item}_${change.value?.verb}`);
            } else if (
              change.field === "feed" &&
              change.value?.item === "post"
            ) {
              eventTypes.add(`${change.value?.item}_${change.value?.verb}`);
            }
          }
        }

        // Xử lý messaging
        if (entry?.messaging?.length) {
          for (const msg of entry.messaging) {
            // Referral webhook
            if (msg.referral) {
              await this.processEventType(
                "referral",
                FACEBOOK_ACTIONS.FACEBOOK_REFERRAL,
                {
                  entryId: id,
                  messaging: msg,
                  webhookLogId,
                },
                referralResults,
                eventTypes,
                metadata,
                webhookLogId,
              );
            }
            // Message webhook
            else if (msg.message) {
              // Check nếu message có is_echo thì đổi eventType thành echo
              const eventType = msg.message.is_echo ? "echo" : "message";
              await this.processEventType(
                eventType,
                FACEBOOK_ACTIONS.FACEBOOK_MESSAGE,
                {
                  entryId: id,
                  messaging: msg,
                  webhookLogId,
                },
                messageResults,
                eventTypes,
                metadata,
                webhookLogId,
              );
            }
            // Delivery webhook
            else if (msg.delivery) {
              await this.processEventType(
                "delivery",
                FACEBOOK_ACTIONS.FACEBOOK_DELIVERY,
                {
                  messaging: msg,
                  // Ưu tiên dùng webhookLogId từ payload (cho retry jobs) hoặc tạo mới
                  webhookLogId,
                  retry: payload._retry ?? undefined,
                  entryId: id,
                  entryTime: entry.time,
                  object: payload.object,
                },
                deliveryResults,
                eventTypes,
                metadata,
                webhookLogId,
              );
            } else if (msg.read) {
              eventTypes.add("read");
            } else {
              eventTypes.add("unknown");
            }
          }
        }
      }
    }

    // Update events trong metadata
    if (eventTypes.size > 0) {
      metadata.events = Array.from(eventTypes);
    }

    // Update webhook log với event (facebook_unknown hoặc facebook_page) và metadata
    await this.updateWebhookLogUseCase.execute(webhookLogId, {
      event: baseEvent,
      metadata,
    });

    // Tổng hợp kết quả
    const totalFailed =
      commentResults.failed +
      referralResults.failed +
      messageResults.failed +
      deliveryResults.failed;

    return {
      ok: true,
      totalFailed: totalFailed,
      commentResults: commentResults,
      referralResults: referralResults,
      messageResults: messageResults,
      deliveryResults: deliveryResults,
    };
  }

  /**
   * Update webhook log với thông tin lỗi
   */
  private async updateWebhookLogError(
    webhookLogId: string,
    eventType: string,
    errorMessage: string,
  ): Promise<void> {
    try {
      // Lấy webhook log hiện tại
      const existingLog =
        await this.getWebhookLogByIdUseCase.execute(webhookLogId);
      if (!existingLog) {
        this.logger.warn(`Webhook log ${webhookLogId} not found`);
        return;
      }

      // Lấy metadata hiện tại hoặc tạo mới
      const metadata = existingLog.metadata || {
        events: [],
        descriptions: [],
        isError: false,
        errors: [],
      };

      // Đảm bảo descriptions là array
      if (!Array.isArray(metadata.descriptions)) {
        metadata.descriptions = [];
      }

      // Đảm bảo errors là array
      if (!Array.isArray(metadata.errors)) {
        metadata.errors = [];
      }

      // Đánh dấu có lỗi
      metadata.isError = true;

      // Add lỗi vào descriptions
      metadata.descriptions.push({
        type: eventType,
        description: `Error: ${errorMessage}`,
        error: true,
      });

      // Add lỗi vào errors array
      metadata.errors.push({
        type: eventType,
        message: errorMessage,
      });

      // Update webhook log
      await this.updateWebhookLogUseCase.execute(webhookLogId, {
        metadata,
      });
    } catch (updateError) {
      this.logger.error(
        `Failed to update webhook log with error: ${updateError.message}`,
      );
    }
  }
}
