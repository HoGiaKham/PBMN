import { Injectable, Logger } from "@nestjs/common";
import { FacebookMessageService } from "src/domains/facebook-domain/facebook-messages/facebook-message.service";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { FacebookActionResult } from "./facebook-action-result.type";
import { FacebookWebhookProducer } from "src/interfaces/queue-webhook/producers/facebook-webhook.producer";

@Injectable()
export class FacebookDeliveryExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookDeliveryExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_DELIVERY;

  constructor(
    // private readonly httpService: HttpService,
    // private readonly notificationGateway: NotificationGateway,
    // private readonly channelsService: ChannelsService,
    private readonly facebookMessageService: FacebookMessageService,
    private readonly facebookProducer: FacebookWebhookProducer,
    // private readonly facebookConversationService: FacebookConversationService,
  ) {}

  async execute(payload: {
    messaging: any;
    webhookLogId: string;
    retry?: number;
    entryId?: string;
    entryTime?: number;
    object?: string;
  }): Promise<FacebookActionResult> {
    const { messaging, entryId, entryTime, object } = payload;
    // Lấy retry từ payload (nếu được set từ retry job)
    const retry = payload.retry ?? 0;
    const mids = messaging.delivery?.mids || [];

    if (mids.length === 0) {
      // Nếu có watermark nhưng không có mids, đây là webhook marker không cần xử lý
      if (messaging.delivery?.watermark) {
        return {
          success: true,
          description:
            "Watermark delivery webhook - skipping (no action needed)",
        };
      }
      // Nếu không có watermark và không có mids → báo lỗi
      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "delivery",
            message: "No mids found in delivery webhook and no watermark",
          },
        ],
      };
    }

    // Update delivery status cho các messages
    const updatedCount = await this.facebookMessageService.updateDelivery(mids);

    // Select lại các mids để verify xem có mids nào chưa hoàn thành không
    const incompleteMids =
      await this.facebookMessageService.findIncompleteMids(mids);

    if (incompleteMids.length > 0) {
      // Retry logic: chỉ cho phép retry 2 lần (tổng 3 lần thử)
      // - Lần đầu (retry = 0) → attempt 1, nếu fail → retry = 1 (attempt 2)
      // - Retry 1 (retry = 1) → attempt 2, nếu fail → retry = 2 (attempt 3)
      // - Retry 2 (retry = 2) → attempt 3, nếu fail → không vào job nữa
      if (retry < 2) {
        const nextRetry = retry + 1;
        const delaySeconds = 60; // Delay 60 giây trước khi retry
        const delayMs = delaySeconds * 1000;

        // Tạo lại payload y chang payload ban đầu, chỉ khác danh sách mids
        const retryMessaging = {
          ...messaging,
          delivery: {
            ...messaging.delivery,
            mids: incompleteMids, // Chỉ thay đổi danh sách mids
          },
        };

        // Tạo lại payload y chang payload ban đầu với _retry và _webhookLogId ngang cấp với object
        const retryPayload = {
          object: object || "page",
          entry: [
            {
              id:
                entryId ||
                messaging.recipient?.id ||
                messaging.sender?.id ||
                "unknown",
              ...(entryTime && { time: entryTime }),
              messaging: [retryMessaging],
            },
          ],
          _retry: nextRetry, // Lưu retry ngang cấp với object
          _webhookLogId: payload.webhookLogId, // Lưu webhookLogId để tracking, ngang cấp với object
        };

        // Enqueue lại với delay
        await this.facebookProducer.enqueueWebhook(
          {
            source: `facebook_delivery_retry_${nextRetry}`,
            payload: retryPayload,
            webhookLogId: payload.webhookLogId,
          },
          { delay: delayMs },
        );

        const attemptNumber = nextRetry + 1; // attempt 1 = retry 0, attempt 2 = retry 1, attempt 3 = retry 2
        return {
          success: true,
          description: `Updated ${updatedCount} messages. ${incompleteMids.length} mids queued for retry (attempt ${attemptNumber}/3)`,
        };
      } else {
        // Retry đã đạt 3 lần (attempt 3), không vào job nữa, chỉ update lỗi vào webhook log hiện tại
        const attemptNumber = retry + 1; // attempt 3 = retry 2
        return {
          success: false,
          isError: true,
          errors: [
            {
              type: "delivery",
              message: `Failed to update delivery for ${incompleteMids.length} mids after ${attemptNumber} attempts`,
              details: { incompleteMids, attemptNumber },
            },
          ],
          description: `Failed to update delivery for ${incompleteMids.length} mids after ${attemptNumber} attempts`,
        };
      }
    }

    return {
      success: true,
      description: `Updated ${updatedCount} messages delivery status`,
    };
  }
}


