import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { NotificationGateway } from 'src/interfaces/websocket/gateways/notification.gateway'
import { Repository } from 'typeorm'
import { Notification } from './entities/notification.entity'
import { NotificationPayload } from 'src/interfaces/websocket/types/notification.types'

@Injectable()
export class NotificationService {
	constructor(
		@InjectRepository(Notification)
		private readonly notificationRepo: Repository<Notification>,
		private readonly notificationGateway: NotificationGateway,
	) { }

	async notifyUser(userId: number, data: NotificationPayload) {
		this.notificationGateway.sendToUser(userId, data)
		const entity = this.notificationRepo.create({ userId, type: data.type, content: data.message })
		const saved = await this.notificationRepo.save(entity)

		return saved
	}

}
