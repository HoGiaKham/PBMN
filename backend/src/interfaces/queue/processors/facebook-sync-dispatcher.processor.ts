import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { QUEUES } from "src/shared/value-objects/queue.constants";
import { JobRegistry } from "../registry/job-registry.service";

@Injectable()
@Processor(QUEUES.FACEBOOK_SYNC, { 
  concurrency: 5, // Giảm từ 50 xuống 5 để tránh deadlock khi sync nhiều pages
  lockDuration: 1800000, // 30 minutes - sync job có thể chạy tới 30 phút
  stalledInterval: 60000, // Check for stalled jobs every 60s
  lockRenewTime: 900000, // Renew lock every 15 minutes to prevent expiry
})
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
    
    this.logger.log(
      `Dispatch job → ${job.name} (id=${job.id}, attempt=${job.attemptsMade + 1}/${job.opts.attempts || 1})`,
    );
    
    try {
      return await handler.handle(job);
    } catch (error) {
      // Log retry info if job will be retried
      if (job.attemptsMade < (job.opts.attempts || 1) - 1) {
        this.logger.warn(
          `Job ${job.name} (id=${job.id}) failed, will retry (${job.attemptsMade + 1}/${job.opts.attempts || 1})`,
        );
      } else {
        this.logger.error(
          `Job ${job.name} (id=${job.id}) failed after all attempts`,
        );
      }
      throw error;
    }
  }
}
