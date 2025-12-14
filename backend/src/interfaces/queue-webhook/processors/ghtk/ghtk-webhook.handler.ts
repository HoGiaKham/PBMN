import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { GHTKWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class GHTKWebhookHandler implements IJobHandler<GHTKWebhookJob> {
  private readonly logger = new Logger(GHTKWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_GHTK;

  constructor() {}

  /**
   * Job handler - Default success response
   * 
   */
  async handle(job: Job<GHTKWebhookJob>) {
    try {
      const { webhookLogId } = job.data;

      this.logger.log(
        `Processing GHTK webhook - Log ID: ${webhookLogId || "N/A"}`,
      );

      return {
        ok: true,
        success: true,
        provider: "ghtk",
      };
    } catch (error) {
      this.logger.error(`Failed to process GHTK webhook: ${error.message}`);
      return { ok: false, error: error.message };
    }
  }
}
