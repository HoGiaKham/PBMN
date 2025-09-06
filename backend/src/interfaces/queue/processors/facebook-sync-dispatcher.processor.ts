import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { QUEUE_FACEBOOK_SYNC } from "src/common/constants/queue.constants";
import { JobRegistry } from "../registry/job-registry.service";

@Injectable()
@Processor(QUEUE_FACEBOOK_SYNC, { concurrency: 30 })
export class FacebookSyncDispatcherProcessor extends WorkerHost {
  private readonly logger = new Logger(FacebookSyncDispatcherProcessor.name);

  constructor(private readonly registry: JobRegistry) {
    super();
  }
  async process(job: Job): Promise<any> {
    const handler = this.registry.get(job.name);
    if (!handler) {
      this.logger.error(`No handler for job: ${job.name}`);
      throw new Error(`No handler for ${job.name}`);
    }
    this.logger.log(`Dispatch job → ${job.name} (id=${job.id})`);
    return handler.handle(job);
  }
}
