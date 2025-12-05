import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { buildJobName } from "src/common/helper/build-job-name.helper";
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
    const jobId = buildJobName(payload);

    return this.queue.add(JOBS.WEBHOOK_EVENT, payload, {
      jobId: `webhook_events:${jobId}:${timestamp}`,
      delay: options?.delay ?? 0,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }
}


