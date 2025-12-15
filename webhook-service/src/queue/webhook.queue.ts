import { Queue } from "bullmq";
import { env } from "../env";
import { buildJobName } from "../shared/helpers/build-job-name";
import { formatTimestampKeyForQueue } from "../shared/helpers/date-time";
import { JOBS, PREFIX_QUEUE, QUEUES } from "../shared/queue.constants";
import { FacebookWebhookJob } from "../shared/types/facebook-webhook-job";
import { ShippingWebhookJob } from "../shared/types/shipping-webhook-job";
import { LadiPageWebhookJob } from "../shared/types/ladi-page-webhook-job";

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

const ladiPageQueue = new Queue(QUEUES.LADI_PAGE_WEBHOOK, {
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

export async function enqueueShippingWebhook(
	payload: ShippingWebhookJob,
	options?: { delay?: number },
) {
	const timestamp = formatTimestampKeyForQueue();
	const jobId = buildJobName(payload);

	// Xác định job name dựa trên provider
	let jobName: string;
	switch (payload.provider) {
		case "ghn":
			jobName = JOBS.SHIPPING_WEBHOOK_GHN;
			break;
		case "ghtk":
			jobName = JOBS.SHIPPING_WEBHOOK_GHTK;
			break;
		case "spx":
			jobName = JOBS.SHIPPING_WEBHOOK_SPX;
			break;
		case "viettel_post":
			jobName = JOBS.SHIPPING_WEBHOOK_VIETTEL_POST;
			break;
		default:
			throw new Error(`Unknown shipping provider: ${payload.provider}`);
	}

	return shippingQueue.add(jobName, payload, {
		jobId: `${jobName}:${jobId}:${timestamp}`,
		delay: options?.delay ?? 0,
		removeOnComplete: true,
		removeOnFail: true,
	});
}

export async function enqueueLadiPageWebhook(
	payload: LadiPageWebhookJob,
	options?: { delay?: number },
) {
	const timestamp = formatTimestampKeyForQueue();
	const jobId = buildJobName(payload);

	return ladiPageQueue.add(JOBS.LADI_PAGE_WEBHOOK_EVENT, payload, {
		jobId: `${JOBS.LADI_PAGE_WEBHOOK_EVENT}:${jobId}:${timestamp}`,
		delay: options?.delay ?? 0,
		removeOnComplete: true,
		removeOnFail: true,
	});
}
