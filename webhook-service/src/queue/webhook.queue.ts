import { Queue } from "bullmq";
import { env } from "../env";
import { buildJobName } from "../shared/helpers/build-job-name";
import { formatTimestampKeyForQueue } from "../shared/helpers/date-time";
import { JOBS, PREFIX_QUEUE, QUEUES } from "../shared/queue.constants";
import { FacebookWebhookJob } from "../shared/types/facebook-webhook-job";

const facebookQueue = new Queue(QUEUES.FACEBOOK_WEBHOOK, {
	connection: env.redis,
	prefix: PREFIX_QUEUE,
	defaultJobOptions: {
		removeOnComplete: true,
		removeOnFail: true,
	},
});

export async function enqueueFacebookWebhook(
	payload: FacebookWebhookJob,
	options?: { delay?: number },
) {
	const timestamp = formatTimestampKeyForQueue();
	const jobId = buildJobName(payload);

	return facebookQueue.add(JOBS.WEBHOOK_EVENT, payload, {
		jobId: `${JOBS.WEBHOOK_EVENT}:${jobId}:${timestamp}`,
		delay: options?.delay ?? 0,
		removeOnComplete: true,
		removeOnFail: true,
	});
}
