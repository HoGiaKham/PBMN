import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { AdCreatorJob } from "../interfaces/facebook-jobs";

@Injectable()
export class FacebookProducer {
  private readonly logger = new Logger(FacebookProducer.name);
  private static a = 1;

  constructor(@InjectQueue(QUEUES.FACEBOOK) private readonly queue: Queue) { }

  enqueueAdCreator(payload: AdCreatorJob) {
    const now = new Date().toISOString().replace(/[-:.]/g, "").slice(0, 15);
    // Ví dụ: "20250915T103355"
    this.logger.debug(`enqueueAdCreator ${now}`);
    return this.queue.add(JOBS.AD_CREATOR, payload, {
      jobId: `${JOBS.AD_CREATOR}:${payload.batchId}:${++FacebookProducer.a}`,
    });
  }
}
