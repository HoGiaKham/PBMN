import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { GHNWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class GHNWebhookHandler implements IJobHandler<GHNWebhookJob> {
  private readonly logger = new Logger(GHNWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_GHN;

  constructor() {}

  /**
   * Job handler - Log payload từ GHN
   */
  async handle(job: Job<GHNWebhookJob>) {
    try {
      const { payload, webhookLogId } = job.data;

      this.logger.log(`Processing GHN webhook - OrderCode: ${payload.OrderCode}, Status: ${payload.Status}`);
      this.logger.log(`GHN Webhook Payload: ${JSON.stringify(payload, null, 2)}`);

      if (webhookLogId) {
        this.logger.log(`Webhook Log ID: ${webhookLogId}`);
      }

      return {
        ok: true,
        success: true,
        provider: "ghn",
        orderCode: payload.OrderCode,
        status: payload.Status,
      };
    } catch (error) {
      this.logger.error(`Failed to process GHN webhook: ${error.message}`);
      return { ok: false, error: error.message };
    }
  }
}

