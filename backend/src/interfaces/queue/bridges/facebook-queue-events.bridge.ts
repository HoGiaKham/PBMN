import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Queue, QueueEvents } from 'bullmq';
import { QUEUE_FACEBOOK_SYNC } from 'src/common/constants/queue.constants';
import { NotificationGateway } from 'src/interfaces/websocket/gateways/notification.gateway';

function parseJSON(v: any) {
	try { return typeof v === 'string' ? JSON.parse(v) : v; } catch { return undefined; }
}

@Injectable()
export class FacebookQueueEventsBridge implements OnModuleInit, OnModuleDestroy {
	private qe: QueueEvents;

	constructor(
		@InjectQueue(QUEUE_FACEBOOK_SYNC) private readonly queue: Queue,
		private readonly notifier: NotificationGateway,
	) { }

	async onModuleInit() {
		this.qe = new QueueEvents(QUEUE_FACEBOOK_SYNC, {
			connection: { url: process.env.REDIS_URL },
		});

		// PROGRESS
		this.qe.on('progress', async ({ jobId, data }) => {
			console.log(123);
			
			const d = parseJSON(data);
			const userId = d?.userId ?? (await this.getUserId(jobId));
			if (!userId) return;

			this.notifier.sendToUser(userId, {
				type: 'fb.adaccount.progress',
				title: 'Đồng bộ tài khoản quảng cáo',
				message: d?.step ?? 'Đang xử lý…',
				meta: { jobId, pct: d?.pct, step: d?.step, adAccountId: d?.adAccountId },
			} as any);
		});

		// COMPLETED
		this.qe.on('completed', async ({ jobId, returnvalue }) => {
			const rv = parseJSON(returnvalue);
			const userId = rv?.userId ?? (await this.getUserId(jobId));
			if (!userId) return;

			this.notifier.sendToUser(userId, {
				type: 'fb.adaccount.completed',
				title: 'Hoàn tất kết nối ad account',
				message: 'Đã kết nối thành công.',
				meta: { jobId, channelId: rv?.channelId, adAccountId: rv?.adAccountId },
			} as any);
		});

		// FAILED
		this.qe.on('failed', async ({ jobId, failedReason }) => {
			const userId = await this.getUserId(jobId);
			if (!userId) return;

			this.notifier.sendToUser(userId, {
				type: 'fb.adaccount.failed',
				title: 'Kết nối thất bại',
				message: failedReason || 'Đã xảy ra lỗi.',
				meta: { jobId },
			} as any);
		});

		this.qe.on('error', (e) => {
			// log lỗi bridge nếu cần
			console.error('[QueueEvents] error', e);
		});
	}

	private async getUserId(jobId: string) {
		const job = await this.queue.getJob(jobId);
		return job?.data?.userId;
	}

	async onModuleDestroy() {
		await this.qe?.close();
	}
}
