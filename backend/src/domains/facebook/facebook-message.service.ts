import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { FacebookMessageEntity } from './entities/facebook-message.entity'
import { Repository } from 'typeorm'
import { FacebookConversationEntity } from './entities/facebook-conversation.entity'
import { ChannelsService } from '../channels/channels.service'
import { HttpService } from '@nestjs/axios'
import { firstValueFrom } from 'rxjs'
import { FACEBOOK_DEFAULT_LIMIT, FACEBOOK_MESSAGE_FIELDS, FACEBOOK_MESSAGES_ENDPOINT, FACEBOOK_SEND_MESSAGE_ENDPOINT } from 'src/common/constants/facebook.constants'

@Injectable()
export class FacebookMessageService {
	constructor(
		private readonly httpService: HttpService,
		private readonly channelsService: ChannelsService,
		@InjectRepository(FacebookMessageEntity)
		private readonly messageRepo: Repository<FacebookMessageEntity>,

		@InjectRepository(FacebookConversationEntity)
		private readonly conversationRepo: Repository<FacebookConversationEntity>,
	) { }

	async getMessagesByConversation(conversationId: number) {
		return this.messageRepo.find({
			where: { conversationId },
			order: { sentAt: 'ASC' },
			relations: ['internalUser'],
		})
	}

	async getByMessageId(messageId: string) {
		return this.messageRepo.findOne({ where: { messageId } })
	}

	async createMessage(data: Partial<FacebookMessageEntity>) {
		const msg = this.messageRepo.create(data)
		return this.messageRepo.save(msg)
	}

	async deleteMessage(id: number) {
		return this.messageRepo.delete(id)
	}

	async sendMessageToFacebookUser(
		psid: string,
		pageAccessToken: string,
		message: string,
		meta: {
			conversationId: number
			channelId: number
			internalUserId?: number
		}
	) {
		const payload = {
			recipient: { id: psid },
			message: { text: message },
		}

		const params = {
			access_token: pageAccessToken,
		}

		try {
			const response = await firstValueFrom(this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, { params }))

			const fbData = response.data // { recipient_id, message_id }

			// Lưu vào DB nếu gửi thành công
			const newMsg = this.messageRepo.create({
				messageId: fbData.message_id,
				conversationId: meta.conversationId,
				channelId: meta.channelId,
				senderPsid: psid,
				senderName: undefined,
				message: message,
				attachments: null,
				sentAt: new Date(),
				fromInternal: true,
				internalUserId: meta.internalUserId,
				direction: 'outbound',
			})

			await this.messageRepo.save(newMsg)

			return {
				success: true,
				messageId: fbData.message_id,
			}
		} catch (error) {
			console.error('Lỗi gửi tin nhắn Facebook:', error?.response?.data || error.message)
			throw new BadRequestException('Không thể gửi tin nhắn Facebook')
		}
	}

	async syncMessagesFromFacebook(userId: number, conversationId: number): Promise<number> {
		const conv = await this.conversationRepo.findOne({
			where: { id: conversationId },
			relations: ['channel'],
		})

		if (!conv) throw new NotFoundException('Conversation không tồn tại')

		const pageAccessToken = await this.channelsService.getAccessTokenForUserChannel(userId, conv.channelId)

		const messages: any[] = []
		let beforeCursor: string | undefined = undefined
		let hasNext = true

		while (hasNext) {
			try {
				const url = FACEBOOK_MESSAGES_ENDPOINT(conv.conversationId)
				const params: Record<string, any> = {
					access_token: pageAccessToken,
					fields: FACEBOOK_MESSAGE_FIELDS,
					limit: FACEBOOK_DEFAULT_LIMIT,
				}

				if (beforeCursor) {
					params.before = beforeCursor
				}

				const response = await firstValueFrom(this.httpService.get(url, { params }))
				const data = response.data

				if (data?.data?.length) {
					messages.push(...data.data)
					beforeCursor = data.paging?.cursors?.before
					hasNext = !!beforeCursor
				} else {
					hasNext = false
				}
			} catch (error) {
				console.error('Lỗi khi gọi Facebook API:', error?.response?.data || error.message)
				throw error
			}
		}

		// Lưu các message nếu chưa tồn tại
		let synced = 0

		for (const msg of messages) {
			const exists = await this.messageRepo.findOne({ where: { messageId: msg.id } })

			if (!exists) {
				const newMsg = this.messageRepo.create({
					messageId: msg.id,
					conversationId: conv.id,
					channelId: conv.channelId,
					senderPsid: msg.from?.id,
					senderName: msg.from?.name,
					message: msg.message,
					attachments: msg.attachments || null,
					sentAt: new Date(msg.created_time),
					fromInternal: false,
					direction: msg.from?.id === conv.psid ? 'inbound' : 'outbound',
				})

				await this.messageRepo.save(newMsg)
				synced++
			}
		}

		return synced
	}
}
