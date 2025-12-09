import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ViettelPostWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class ViettelPostWebhookHandler implements IJobHandler<ViettelPostWebhookJob> {
  private readonly logger = new Logger(ViettelPostWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_VIETTEL_POST;

  constructor() {}

  /**
   * Job handler - Default success response
   */
  async handle(job: Job<ViettelPostWebhookJob>) {
    try {
      const { webhookLogId } = job.data;

      this.logger.log(`Processing Viettel Post webhook - Log ID: ${webhookLogId || "N/A"}`);

      return {
        ok: true,
        success: true,
        provider: "viettel_post",
      };
    } catch (error) {
      this.logger.error(`Failed to process Viettel Post webhook: ${error.message}`);
      return { ok: false, error: error.message };
    }
  }
}

