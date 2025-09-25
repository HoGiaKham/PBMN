import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { AdCreatorJob } from "../interfaces/facebook-jobs";
import { InjectQueue } from "@nestjs/bullmq";
import { FacebookWebhookJob } from "../interfaces/facebook-webhook";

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

  async enqueueWebhook(payload: FacebookWebhookJob) {
    this.logger.debug(`[Producer] enqueueWebhook: source=${payload.source}`);
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    const yy = now.getFullYear().toString().slice(-2);
    const mm = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const hh = pad(now.getHours());
    const mi = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    const timestamp = `${yy}_${mm}_${dd}_${hh}_${mi}_${ss}`;

    return this.queue.add(JOBS.WEBHOOK_EVENT, payload, {
      jobId: `${JOBS.WEBHOOK_EVENT}:${payload.source}:${timestamp}`,
    });
  }
}
