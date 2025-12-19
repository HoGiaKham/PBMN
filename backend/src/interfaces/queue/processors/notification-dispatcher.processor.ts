import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import {
  MAIN_QUEUE_CONNECTION,
  QUEUES,
} from "src/shared/value-objects/queue.constants";
import { JobRegistry } from "../registry/job-registry.service";

@Injectable()
@Processor(
  { name: QUEUES.NOTIFICATION, configKey: MAIN_QUEUE_CONNECTION },
  { concurrency: 100 },
)
export class NotificationDispatcherProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationDispatcherProcessor.name);

  constructor(private readonly registry: JobRegistry) {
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

