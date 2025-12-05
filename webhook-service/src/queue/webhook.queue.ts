import { Queue } from "bullmq";
import { env } from "../env";
import { buildCacheKey } from "../shared/helpers/build-cache-key";
import { formatTimestampKeyForQueue } from "../shared/helpers/date-time";
import { JOBS, PREFIX_QUEUE, QUEUES } from "../shared/queue.constants";
import { FacebookWebhookJob } from "../shared/types/facebook-webhook-job";
import { ShippingWebhookJob } from "../shared/types/shipping-webhook-job";

const facebookQueue = new Queue(QUEUES.FACEBOOK_WEBHOOK, {
	connection: env.redis,
	prefix: PREFIX_QUEUE,
	defaultJobOptions: {
		removeOnComplete: true,
		removeOnFail: true,
	},
});

const shippingQueue = new Queue(QUEUES.SHIPPING_WEBHOOK, {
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
	const rawJobId = buildCacheKey("facebook:webhook", payload);
	const safeJobId = rawJobId.replace(/:/g, "-");

	return facebookQueue.add(JOBS.WEBHOOK_EVENT, payload, {
		jobId: `${JOBS.WEBHOOK_EVENT}-${safeJobId}-${timestamp}`,
		delay: options?.delay ?? 0,
		removeOnComplete: true,
		removeOnFail: true,
	});
}

export async function enqueueShippingWebhook(
	payload: ShippingWebhookJob,
	options?: { delay?: number },
) {
	const timestamp = formatTimestampKeyForQueue();
	// Use type and timestamp as keys to avoid duplication
	const jobKey = `${payload.source}-${payload.type}-${timestamp}`;
	const safeJobId = jobKey.replace(/:/g, "-");

	return shippingQueue.add(JOBS.SHIPPING_WEBHOOK_EVENT, payload, {
		jobId: `${JOBS.SHIPPING_WEBHOOK_EVENT}-${safeJobId}`,
		delay: options?.delay ?? 0,
		removeOnComplete: true,
		removeOnFail: true,
	});
}
