import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Queue } from "bullmq";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { formatTimestampKeyForQueue } from "src/common/helper/date-time.helper";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { AdCreatorJob, FacebookConversionPurchaseJob } from "../interfaces/facebook-jobs";
import { FacebookWebhookJob } from "src/interfaces/queue-webhook/interfaces/facebook-webhook";

@Injectable()
export class FacebookProducer {
  private readonly logger = new Logger(FacebookProducer.name);

  constructor(
    @InjectQueue(QUEUES.FACEBOOK) private readonly queue: Queue,
    private readonly flowProducer: FlowProducer,
  ) {}

  /**
   * Enqueue một batch gồm nhiều job con
   */
  async enqueueAdCreator(
    batchId: string,
    userId: string,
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
      children: items.map((payload) => ({
        name: JOBS.AD_CREATOR,
        queueName: QUEUES.FACEBOOK,
        data: payload,
        opts: {
          jobId: `${JOBS.AD_CREATOR}:${batchId}:${payload.jobId}`,
          removeOnComplete: true,
          removeOnFail: true,
        },
      })),
    });

    return flow;
  }

  async enqueueWebhook(
    payload: FacebookWebhookJob,
    options?: { delay?: number },
  ) {
    // this.logger.debug(`[Producer] enqueueWebhook: source=${payload.source}`);
    const timestamp = formatTimestampKeyForQueue();
    const jobId = buildCacheKey("facebook:webhook", payload);

    return this.queue.add(JOBS.WEBHOOK_EVENT, payload, {
      jobId: `${JOBS.WEBHOOK_EVENT}:${jobId}:${timestamp}`,
      delay: options?.delay ?? 0,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }

  /**
   * Enqueue Facebook Conversion API event
   */
  async enqueueFacebookConversion(
    payload: FacebookConversionPurchaseJob,
    options?: { delay?: number },
  ) { 
    const timestamp = formatTimestampKeyForQueue();
    const jobId = buildCacheKey("facebook:conversion:purchase", {
      timestamp,
    });

    return this.queue.add(JOBS.FACEBOOK_CONVERSION_PURCHASE, payload, {
      jobId: `${JOBS.FACEBOOK_CONVERSION_PURCHASE}:${jobId}:${timestamp}`,
      delay: options?.delay ?? 0,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }
}
