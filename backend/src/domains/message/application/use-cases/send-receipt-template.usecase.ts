import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { GetChannelByIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-id.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { SendReceiptTemplateDto } from "src/domains/facebook-domain/facebook-messages/application/dto/send-receipt-template.dto";
import { SendReceiptTemplateToFacebookUseCase } from "src/domains/facebook-domain/facebook-messages/application/use-cases/send-receipt-template-to-facebook.usecase";
import { User } from "src/domains/users/domain/entities/user.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { MessageType } from "src/shared/enums/message.enums";
import { Repository } from "typeorm";
import { CreateMessageUseCase } from "./create-message.usecase";

/**
 * Use case: Gửi receipt template
 * Flow:
 * 1. Validate channel access
 * 2. Gửi receipt template lên Facebook (FacebookMessageService.sendReceiptTemplateToFacebook)
 * 3. Lưu message vào database
 * 4. Update conversation (snippet, lastMessageAt)
 * 5. Emit socket events
 */
@Injectable()
export class SendReceiptTemplateUseCase {
  private readonly logger = new Logger(SendReceiptTemplateUseCase.name);

  constructor(
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
    private readonly createMessageUseCase: CreateMessageUseCase,
    private readonly sendReceiptTemplateToFacebookUseCase: SendReceiptTemplateToFacebookUseCase,
    private readonly notificationGateway: NotificationGateway,

    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) {}

  async execute(user: User, dto: SendReceiptTemplateDto): Promise<HttpResult> {
    try {
      const { id: userId, username } = user;
      const {
        psid,
        conversationId,
        channelId,
        recipient_name,
        order_number,
        currency,
        payment_method,
        summary,
        elements,
        address,
      } = dto;

      // 1. Xác thực user có quyền truy cập channel
      const channel: Channel = await this.getChannelByIdUseCase.execute(
        userId,
        channelId,
      );
      const accessToken = channel.accountChannels?.find(
        (ac) => ac.userId === userId,
      )?.accessToken;

      if (!accessToken) {
        return {
          success: false,
          message: "Không tìm thấy quyền truy cập cho channel này",
          errorCode: "UNAUTHORIZED",
          statusCode: 401,
          details: { channelId },
          timestamp: new Date().toISOString(),
        };
      }

      // 2. Tạo receipt template payload từ DTO
      // Convert address thành street_1 và street_2 cho Facebook API
      const facebookAddress = address
        ? {
            street_1: address.address || "",
            street_2: undefined,
            city: address.city,
            state: address.state,
            postal_code: address.postal_code,
            country: address.country,
          }
        : undefined;

      const attachment = {
        type: "template",
        payload: {
          template_type: "receipt",
          recipient_name,
          order_number,
          currency,
          payment_method: payment_method || "COD",
          ...(dto.order_url && { order_url: dto.order_url }),
          ...(dto.timestamp && { timestamp: dto.timestamp }),
          summary: {
            total_cost: summary.total_cost,
            total_tax: summary.total_tax,
            shipping_cost: summary.shipping_cost,
            subtotal: summary.subtotal,
          },
          elements,
          ...(facebookAddress && { address: facebookAddress }),
        },
      };

      const receiptPayload = {
        recipient: { id: psid },
        message: {
          attachment,
        },
      };

      // 3. Gửi receipt template tới Facebook (chỉ gửi, không lưu DB)
      const fbResponse =
        await this.sendReceiptTemplateToFacebookUseCase.execute(
          receiptPayload,
          accessToken,
        );

      const sentAt = new Date();

      // 4. Lưu tin nhắn vào database
      const newMsg = await this.createMessageUseCase.execute({
        messageId: fbResponse.message_id,
        conversationId,
        channelId,
        senderPsid: psid,
        senderName: username,
        attachments: { data: [attachment] },
        sentAt: sentAt,
        fromInternal: true,
        internalUserId: userId,
        direction: "outbound",
        messageType: MessageType.RECEIPT_TEMPLATE,
      });

      // 5. Cập nhật conversation (snippet, lastMessageAt)
      const conversation = await this.conversationRepo.findOne({
        where: { id: conversationId },
      });

      if (conversation) {
        const snippet = `Bạn đã gửi đơn hàng #${order_number}`;

        conversation.snippet = snippet;
        conversation.lastMessageAt = sentAt;
        conversation.isRead = true;

        const updatedConversation =
          await this.conversationRepo.save(conversation);

        // 6. Phát socket events để clients nhận real-time update
        const roomId = `channel:${channelId}`;
        this.notificationGateway.sendToGroup(
          roomId,
          `channel:${channelId}:new_message`,
          newMsg as any,
        );
        this.notificationGateway.sendToGroup(
          roomId,
          `channel:${channelId}:conversation_update`,
          updatedConversation as any,
        );
      }

      return {
        success: true,
        message: "Gửi receipt template thành công",
        data: { messageId: fbResponse.message_id, attachment },
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || "Không thể gửi receipt template",
        errorCode: error.code || "SEND_RECEIPT_TEMPLATE_FAILED",
        statusCode: error.status || 500,
        details: error.response?.error || undefined,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
