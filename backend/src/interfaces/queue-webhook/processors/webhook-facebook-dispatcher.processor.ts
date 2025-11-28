import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { QUEUES, WEBHOOK_QUEUE_CONNECTION } from "src/shared/value-objects/queue.constants";
import { JobWebhookRegistry } from "../registry/job-registry.service";
 
@Injectable()
@Processor(
	{ name: QUEUES.FACEBOOK_WEBHOOK, configKey: WEBHOOK_QUEUE_CONNECTION },
	{ concurrency: 50 },
)
export class FacebookWebhookDispatcherProcessor extends WorkerHost {
	private readonly logger = new Logger(
		FacebookWebhookDispatcherProcessor.name,
	);

	constructor(private readonly registry: JobWebhookRegistry) {
		super();
	}

	async process(job: Job): Promise<any> {
		const handler = this.registry.get(job.name); 
		if (!handler) {
			this.logger.error(`No handler for job: ${job.name}`);
			throw new Error(`No handler for ${job.name}`);
		} 
		this.logger.debug(`Processing job: ${job.name}`);
		return handler.handle(job);
	}
}


