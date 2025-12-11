import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import {
  QUEUES,
  WEBHOOK_QUEUE_CONNECTION,
} from "src/shared/value-objects/queue.constants";
import { JobWebhookRegistry } from "../registry/job-registry.service";

@Injectable()
@Processor(
  { name: QUEUES.SHIPPING_WEBHOOK, configKey: WEBHOOK_QUEUE_CONNECTION },
  { concurrency: 50 },
)
export class ShippingWebhookDispatcherProcessor extends WorkerHost {
  private readonly logger = new Logger(ShippingWebhookDispatcherProcessor.name);

  constructor(private readonly registry: JobWebhookRegistry) {
    super();
  }

  async process(job: Job): Promise<any> {
    const handler = this.registry.get(job.name);
    if (!handler) {
      this.logger.error(`No handler for job: ${job.name}`);
      throw new Error(`No handler for ${job.name}`);
    }
    return handler.handle(job);
  }
}
