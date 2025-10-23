import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { WebhookService } from "src/domains/webhook/webhook.service";
import { FacebookWebhookJob } from "src/interfaces/queue/interfaces/facebook-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import {
  FACEBOOK_ACTIONS,
  JOBS,
} from "src/shared/value-objects/queue.constants";
import { FacebookActionExecutorRegistry } from "./facebook-actions/facebook-action-executor.registry";
import { IFacebookActionExecutor } from "./facebook-actions/facebook-action-executor.interface";

@Injectable()
export class FacebookWebhookHandler implements IJobHandler<FacebookWebhookJob> {
  private readonly logger = new Logger(FacebookWebhookHandler.name);

  readonly key = JOBS.WEBHOOK_EVENT;

  constructor(
    private readonly executorRegistry: FacebookActionExecutorRegistry,
    private readonly webhookService: WebhookService,
  ) { }

  /**
   * Job handler
   */
  async handle(job: Job<FacebookWebhookJob>) {
    try {
      const { source, payload } = job.data;

      const { event, description, executor } = this.parseFacebookWebhook(payload);

      await this.webhookService.handleWebhookLog(
        source,
        { ...payload, description },
        event,
      );

      if (!executor) {
        this.logger.error(`No executor found for event=${event}`);
        return { ok: false, reason: "NO_EXECUTOR" };
      }

      await executor.execute(payload);

      // this.logger.log(`[Webhook][${source}] ${event} -> ${description}`);

      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  /**
   * Phân tích payload webhook Facebook
   * - Nếu là Messenger (object=page + messaging) → xử lý riêng
   * - Nếu có changes (ad_account, permissions...) → xử lý theo field
   */
  parseFacebookWebhook(payload: any): {
    event: string;
    description: string;
    executor?: IFacebookActionExecutor;
  } {
    const objectType = payload?.object;
    const entry = payload?.entry?.[0];

    // 1️⃣ Messenger webhook (tin nhắn Page)
    if (objectType === "page" && entry?.messaging?.length) {
      const msg = entry.messaging[0];
      const senderId = msg.sender?.id;
      const recipientId = msg.recipient?.id;

      // 1️⃣ User gửi tin nhắn đến Page
      if (msg.message) {
        const executor = this.executorRegistry.get(
          FACEBOOK_ACTIONS.FACEBOOK_MESSAGE,
        );
        const text = msg.message?.text;
        const mid = msg.message?.mid;

        return {
          event: "messenger_message",
          description: `Tin nhắn mới từ PSID ${senderId} đến ${recipientId}: "${text || "(không có text)"}" (mid=${mid})`,
          executor,
        };
      }

      // 2️⃣ Delivery webhook
      if (msg.delivery) {
        const executor = this.executorRegistry.get(
          FACEBOOK_ACTIONS.FACEBOOK_DELIVERY,
        );
        const mids = msg.delivery.mids || [];
        const watermark = msg.delivery.watermark;
        return {
          event: "messenger_delivery",
          description: `Xác nhận đã gửi thành công ${mids.length} tin nhắn tới PSID ${senderId} (watermark=${watermark})`,
          executor,
        };
      }

      // 3️⃣ Read webhook
      if (msg.read) {
        const watermark = msg.read.watermark;
        const seq = msg.read.seq;
        return {
          event: "messenger_read",
          description: `PSID ${senderId} đã đọc tin nhắn đến watermark=${watermark}, seq=${seq}`,
        };
      }

      // 4️⃣ Trường hợp khác (optional)
      return {
        event: "messenger_unknown",
        description: `Webhook Messenger không xác định: ${JSON.stringify(msg)}`,
      };
    }

    // 2️⃣ Trường hợp không có changes → unknown
    if (!entry?.changes?.length) {
      return { event: "unknown", description: "Không phân tích được payload" };
    }

    // 3️⃣ Ads / Permission / Comment webhook
    const change = entry.changes[0];
    const field = change.field;
    const value = change.value;

    switch (field) {
      case "in_process_ad_objects": {
        const { id, level, status_name } = value;
        return {
          event: "ad_object_update",
          description: `${level} (${id}) chuyển sang trạng thái ${status_name}`,
        };
      }

      case "with_issues_ad_objects": {
        return {
          event: "ad_object_issue",
          description: `${value.level} (${value.id}) gặp lỗi ${value.error_code}: ${value.error_message}`,
        };
      }

      case "creative_fatigue": {
        return {
          event: "creative_fatigue",
          description: `AdGroup ${value.adgroup_id} trong Account ${value.ad_account_id} fatigue ${value.creative_fatigue_level}: ${value.creative_fatigue_message}`,
        };
      }

      case "ad_recommendations": {
        return {
          event: "ad_recommendations",
          description: `AdAccount ${value.ad_account_id} có đề xuất ${value.recommendation_type}: ${value.recommendation_message}`,
        };
      }

      case "plugin_comment": {
        return {
          event: "plugin_comment",
          description: `User ${value.from.name} (${value.from.id}) đã comment: "${value.message}" (id=${value.id})`,
        };
      }

      case "ad_account": {
        return {
          event: "ad_account_update",
          description: `AdAccount ${value.id} (Business ${value.business}) status=${value.account_status}, disable_reason=${value.disable_reason}`,
        };
      }

      case "permissions": {
        return {
          event: "permissions_update",
          description: `User ${entry.uid} permission ${field} -> ${value.verb}`,
        };
      }

      default:
        return { event: field, description: `Webhook nhận event ${field}` };
    }
  }
}
