import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { WebhookService } from "src/domains/webhook/webhook.service";
import { FacebookWebhookJob } from "src/interfaces/queue/interfaces/facebook-webhook";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class FacebookWebhookHandler implements IJobHandler<FacebookWebhookJob> {
  private readonly logger = new Logger(FacebookWebhookHandler.name);

  readonly key = JOBS.WEBHOOK_EVENT;

  constructor(private readonly webhookService: WebhookService) {}

  /**
   * Job handler
   */
  async handle(job: Job<FacebookWebhookJob>) {
    await this.webhookService.handleWebhookLog(
      job.data.source,
      job.data.payload,
    );
    return { ok: true };
  }
}
