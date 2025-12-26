import { HttpService } from "@nestjs/axios";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { AccountChannel } from "../../domain/entities/account-channel.entity";

/**
 * Use case: Toggle block/unblock user trong Facebook
 * Gọi API Facebook để block hoặc unblock user, sau đó cập nhật trạng thái is_blocked trong conversation
 */
@Injectable()
export class ToggleBlockUserUseCase {
	private readonly logger = new Logger(ToggleBlockUserUseCase.name);

	constructor(
		private readonly httpService: HttpService,
		@InjectRepository(AccountChannel)
		private readonly accountChannelRepo: Repository<AccountChannel>,
		@InjectRepository(ConversationEntity)
		private readonly conversationRepo: Repository<ConversationEntity>,
	) { }

	async execute(data: {
		userId: string;
		channelId: string;
		psid: string;
	}): Promise<HttpResult> {
		// 1. Lấy access token từ AccountChannel
		const accountChannel = await this.accountChannelRepo.findOne({
			where: {
				userId: data.userId,
				channelId: data.channelId,
				isActive: true,
			},
		});

		if (!accountChannel || !accountChannel.accessToken) {
			throw new NotFoundException(
				"Không tìm thấy access token hợp lệ cho channel này",
			);
		}

		// 2. Tìm conversation theo psid và channelId
		const conversation = await this.conversationRepo.findOne({
			where: {
				psid: data.psid,
				channelId: data.channelId,
			},
		});

		if (!conversation) {
			throw new NotFoundException(
				"Không tìm thấy conversation với psid và channelId này",
			);
		}

		// 3. Xác định hành động: block hoặc unblock (toggle)
		const currentIsBlocked = conversation.isBlocked ?? false;
		const shouldBlock = !currentIsBlocked; // Nếu đang không block thì block, ngược lại unblock

		// 4. Gọi Facebook API để block/unblock user
		try {
			const url = `${FACEBOOK_GRAPH_API_URL}/me/blocked`;
			const payload = {
				user: [data.psid],
			};

			if (shouldBlock) {
				// Block user: POST với user array
				await this.httpService.axiosRef.post(url, payload, {
					params: {
						access_token: accountChannel.accessToken,
					},
					headers: {
						"Content-Type": "application/json",
					},
				});
			} else {
				// Unblock user: DELETE với user array
				await this.httpService.axiosRef.delete(url, {
					params: {
						access_token: accountChannel.accessToken,
						user: data.psid,
					},
				});
			}

			// 5. Cập nhật trạng thái is_blocked trong conversation
			conversation.isBlocked = shouldBlock;
			await this.conversationRepo.save(conversation);

			return {
				success: true,
				message: `Người dùng đã được ${shouldBlock ? "chặn" : "bỏ chặn"}`,
				data: shouldBlock,
			};
		} catch (error) {
			return {
				success: false,
				message: `Không thể ${shouldBlock ? "chặn" : "bỏ chặn"} người dùng`,
				errorCode: "TOGGLE_BLOCK_USER_FAILED",
				statusCode: 500,
				details: error.response?.error || undefined,
				timestamp: new Date().toISOString(),
			}
		}
	}
}

