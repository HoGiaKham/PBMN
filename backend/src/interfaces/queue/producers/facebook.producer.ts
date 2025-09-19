import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { AdCreatorJob } from "../interfaces/facebook-jobs";

@Injectable()
export class FacebookProducer {
  private readonly logger = new Logger(FacebookProducer.name);

  constructor(private readonly flowProducer: FlowProducer) {}

  /**
   * Enqueue một batch gồm nhiều job con
   */
  async enqueueAdCreator(
    batchId: number,
    userId: number,
    items: AdCreatorJob[],
  ) {
    this.logger.debug(`enqueueBatchWithJobs - batchId=${batchId}`);

    const flow = await this.flowProducer.add({
      name: JOBS.AD_BATCH_CREATOR,
      queueName: QUEUES.FACEBOOK,
      data: { batchId, userId },
      opts: {
        jobId: `${JOBS.AD_CREATOR}:${batchId}`,
        removeOnComplete: true,
        removeOnFail: true,
      },
      children: items.map((payload, index) => ({
        name: JOBS.AD_CREATOR,
        queueName: QUEUES.FACEBOOK,
        data: payload,
        opts: {
          jobId: `${JOBS.AD_CREATOR}:${batchId}:${payload.jobId}`,
          removeOnComplete: true,
          removeOnFail: true,
          delay: index * 60_000,
        },
      })),
    });

    return flow;
  }
}
