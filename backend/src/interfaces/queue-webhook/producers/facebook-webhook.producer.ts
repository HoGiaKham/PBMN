import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { formatTimestampKeyForQueue } from "src/common/helper/date-time.helper";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { FacebookWebhookJob } from "../interfaces/facebook-webhook";

@Injectable()
export class FacebookWebhookProducer {
  private readonly logger = new Logger(FacebookWebhookProducer.name);

  constructor(
    @InjectQueue(QUEUES.FACEBOOK_WEBHOOK) private readonly queue: Queue,
  ) { }

  async enqueueWebhook(
    payload: FacebookWebhookJob,
    options?: { delay?: number },
  ) {
    const timestamp = formatTimestampKeyForQueue();
    const jobId = buildCacheKey("facebook:webhook", payload);

    return this.queue.add(JOBS.WEBHOOK_EVENT, payload, {
      jobId: `${JOBS.WEBHOOK_EVENT}:${jobId}:${timestamp}`,
      delay: options?.delay ?? 0,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }
}


