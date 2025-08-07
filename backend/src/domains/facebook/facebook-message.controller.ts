import { Body, Controller, Get, Param, Post, Delete, HttpStatus, HttpException, UseGuards } from '@nestjs/common'
import { FacebookMessageService } from './facebook-message.service'
import { FacebookMessageEntity } from './entities/facebook-message.entity'
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator'
import { ChannelsService } from '../channels/channels.service'
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard'

@UseGuards(JwtAuthGuard)
@Controller('facebook/messages')
export class FacebookMessageController {
	constructor(
		private readonly channelsService: ChannelsService,
		private readonly facebookMessageService: FacebookMessageService
	) { }

	// GET /facebook/messages/conversation/:conversationId
	@Get('conversation/:conversationId')
	async getByConversation(@Param('conversationId') conversationId: number): Promise<FacebookMessageEntity[]> {
		return this.facebookMessageService.getMessagesByConversation(conversationId)
	}

	// GET /facebook/messages/:messageId
	@Get(':messageId')
	async getByMessageId(@Param('messageId') messageId: string): Promise<FacebookMessageEntity | null> {
		return this.facebookMessageService.getByMessageId(messageId)
	}

	// POST /facebook/message
	@Post()
	async create(@Body() body: Partial<FacebookMessageEntity>): Promise<FacebookMessageEntity> {
		return this.facebookMessageService.createMessage(body)
	}

	// DELETE /facebook/messages/:id
	@Delete(':id')
	async remove(@Param('id') id: number) {
		return this.facebookMessageService.deleteMessage(id)
	}

	// POST /facebook/messages/send
	@Post('send')
	async sendMessage(
		@CurrentUserId() userId: number,
		@Body()
		body: {
			psid: string
			message: string
			conversationId: number
			channelId: number
		}
	) {
		const { psid, message, conversationId, channelId } = body

		// Lấy Page Access Token từ bảng account_channel theo userId
		const channel = await this.channelsService.getById(userId, channelId)
		const accessToken = channel.accountChannels?.[0]?.accessToken

		if (!accessToken) {
			throw new Error('Không tìm thấy pageAccessToken cho user/channel')
		}

		// Gọi service gửi & lưu tin nhắn
		return this.facebookMessageService.sendMessageToFacebookUser(psid, accessToken, message, {
			conversationId,
			channelId,
			internalUserId: userId,
		})
	}

	// POST /facebook/messages/sync/:conversationId
	@Post('sync/:conversationId')
	async syncConversationMessages(
		@CurrentUserId() userId: number,
		@Param('conversationId') conversationId: number
	) {
		try {
			const result = await this.facebookMessageService.syncMessagesFromFacebook(userId, conversationId)
			return { success: true, synced: result }
		} catch (err) {
			throw new HttpException(err.message, HttpStatus.INTERNAL_SERVER_ERROR)
		}
	}
}
