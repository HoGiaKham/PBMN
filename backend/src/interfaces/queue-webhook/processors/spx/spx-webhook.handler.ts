import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { SPXWebhookJob } from "src/interfaces/queue-webhook/interfaces/shipping-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class SPXWebhookHandler implements IJobHandler<SPXWebhookJob> {
  private readonly logger = new Logger(SPXWebhookHandler.name);

  readonly key = JOBS.SHIPPING_WEBHOOK_SPX;

  constructor() {}

  /**
   * Job handler - Default success response
   */
  async handle(job: Job<SPXWebhookJob>) {
    try {
      const { webhookLogId } = job.data;

      this.logger.log(
        `Processing SPX webhook - Log ID: ${webhookLogId || "N/A"}`,
      );

      return {
        ok: true,
        success: true,
        provider: "spx",
      };
    } catch (error) {
      this.logger.error(`Failed to process SPX webhook: ${error.message}`);
      return { ok: false, error: error.message };
    }
  }
}
