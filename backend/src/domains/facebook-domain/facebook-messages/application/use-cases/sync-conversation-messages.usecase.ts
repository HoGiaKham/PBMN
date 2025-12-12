import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import {
  normalizeFacebookAttachments,
  normalizeStickerAttachment,
} from "src/common/helper/extract-message-webhook.helper";
import { throwFacebookException } from "src/common/exceptions";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { IMessageRepository } from "src/domains/message/domain/repositories/message.repository.interface";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_MESSAGE_FIELDS,
  FACEBOOK_MESSAGES_ENDPOINT,
} from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Đồng bộ messages từ Facebook cho một conversation
 * Flow:
 * 1. Lấy toàn bộ messages từ Facebook API (pagination với cursor)
 * 2. Lọc bỏ messages đã tồn tại trong DB
 * 3. Normalize attachments (image_data, video_data, file_url, template...)
 * 4. Xử lý sticker riêng (nếu có)
 * 5. Xác định direction (inbound/outbound)
 * 6. Lưu vào DB
 *
 * Method này có thể tái sử dụng ở nhiều nơi (sync manual, webhook, background job...)
 */
@Injectable()
export class SyncConversationMessagesUseCase {
  private readonly logger = new Logger(SyncConversationMessagesUseCase.name);

  constructor(
    private readonly httpService: HttpService,
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
  ) {}

  async execute(
    conversation: ConversationEntity,
    fbConversationId: string,
    accessToken: string,
  ): Promise<{ synced: number; lastMessage: any }> {
    const messages: any[] = [];
    let beforeCursor: string | undefined = undefined;
    let hasNext = true;

    // 1. Lấy toàn bộ messages từ Facebook với pagination
    while (hasNext) {
      try {
        const url = FACEBOOK_MESSAGES_ENDPOINT(fbConversationId);
        const params: Record<string, any> = {
          access_token: accessToken,
          fields: FACEBOOK_MESSAGE_FIELDS,
          limit: FACEBOOK_DEFAULT_LIMIT,
        };

        if (beforeCursor) {
          params.before = beforeCursor;
        }

        const response = await firstValueFrom(
          this.httpService.get(url, { params }),
        );
        const data = response.data;

        if (data?.data?.length) {
          messages.push(...data.data);
          beforeCursor = data.paging?.cursors?.before;
          hasNext = !!beforeCursor;
        } else {
          hasNext = false;
        }
      } catch (error) {
        throwFacebookException(
          error,
          `Failed to fetch messages page ${fbConversationId}: ${error.message}`,
        );
      }
    }

    // 2. Lưu từng message vào DB (sử dụng upsert để tránh duplicate)
    let synced = 0;
    let lastMessage: any = null;

    for (const msg of messages) {
      try {
        // Xử lý attachments
        let normalizedAttachments =
          normalizeFacebookAttachments(msg.attachments) || undefined;

        // Xử lý sticker
        if (msg.sticker) {
          normalizedAttachments = normalizeStickerAttachment(
            msg.sticker,
            msg.id,
            normalizedAttachments,
          );
        }

        // Xác định direction
        const direction =
          msg.from?.id === conversation.psid ? "inbound" : "outbound";

        // Lưu message (upsert - tự động handle duplicate)
        await this.messageRepository.upsertMessage({
          messageId: msg.id,
          conversationId: conversation.id,
          channelId: conversation.channelId,
          senderPsid: msg.from?.id,
          senderName: msg.from?.name,
          message: msg.message,
          attachments: normalizedAttachments || null,
          sentAt: new Date(msg.created_time),
          fromInternal: false,
          direction: direction,
        });

        // Lưu message cuối cùng để return
        lastMessage = {
          ...msg,
          normalizedAttachments,
          direction,
        };

        synced++;
      } catch (error) {
        this.logger.warn(`Failed to sync message ${msg.id}: ${error.message}`);
      }
    }

    return { synced, lastMessage };
  }
}
