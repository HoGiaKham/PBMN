import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { JobRegistry } from "../registry/job-registry.service";
import { QUEUE_FACEBOOK_SYNC } from "src/common/constants/queue.constants";

@Injectable()
@Processor(QUEUE_FACEBOOK_SYNC, {
  concurrency: 5,
  limiter: { max: 100, duration: 60_000 },
})
export class FacebookSyncDispatcherProcessor
  extends WorkerHost
  implements OnModuleInit
{
  private readonly logger = new Logger(FacebookSyncDispatcherProcessor.name);

  constructor(private readonly registry: JobRegistry) {
    super();
  }

  onModuleInit() {
    this.logger.debug(
      `Registered job handlers: ${this.registry.keys().join(", ")}`,
    );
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
