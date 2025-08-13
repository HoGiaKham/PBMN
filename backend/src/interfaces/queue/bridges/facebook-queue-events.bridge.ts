// facebook-queue-events.bridge.ts
import { InjectQueue } from '@nestjs/bullmq'
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Queue, QueueEvents } from 'bullmq'
import IORedis from 'ioredis'
import { PREFIX_QUEUE, QUEUE_FACEBOOK_SYNC } from 'src/common/constants/queue.constants'
import { NotificationService } from 'src/domains/notifications/notifications.service'

@Injectable()
export class FacebookQueueEventsBridge implements OnModuleInit, OnModuleDestroy {
	private readonly logger = new Logger(FacebookQueueEventsBridge.name)
	private queueEvents: QueueEvents

	constructor(
		@InjectQueue(QUEUE_FACEBOOK_SYNC) private readonly queue: Queue,
		private readonly notificationService: NotificationService,
	) { }

	async onModuleInit() {
		// dùng cùng connection với queue nếu bạn đã cấu hình, hoặc tự tạo
		const connection = (this.queue as any).client as IORedis
		this.queueEvents = new QueueEvents(QUEUE_FACEBOOK_SYNC, { connection, prefix: PREFIX_QUEUE })
		await this.queueEvents.waitUntilReady()

		this.queueEvents.on('progress', async ({ data }) => {
			try {
				const { userId, notification } = data as any

				if (notification) {
					this.notificationService.notifyUser(userId, notification)
				}

			} catch (e) {
				this.logger.error(`Progress handler error: ${e.message}`, e.stack)
			}
		})
	}

	async onModuleDestroy() {
		await this.queueEvents?.close()
	}
}
