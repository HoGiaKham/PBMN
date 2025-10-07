import { HttpService } from "@nestjs/axios";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { firstValueFrom } from "rxjs";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_MESSAGE_FIELDS,
  FACEBOOK_MESSAGES_ENDPOINT,
  FACEBOOK_SEND_MESSAGE_ENDPOINT,
} from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";
import { SendFacebookMessageDto } from "./dto/send-facebook-message.dto";
import { FacebookMessageEntity } from "./entities/facebook-message.entity";
import { ChannelsService } from "src/domains/channels/channels.service";
import { User } from "src/domains/users/entities/user.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";

@Injectable()
export class FacebookMessageService {
  constructor(
    private readonly httpService: HttpService,

    private readonly channelsService: ChannelsService,

    @InjectRepository(FacebookMessageEntity)
    private readonly messageRepo: Repository<FacebookMessageEntity>,

    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) {}

  async getMessagesByConversation(conversationId: number) {
    return this.messageRepo.find({
      where: { conversationId },
      order: { sentAt: "ASC" },
      relations: ["internalUser"],
    });
  }

  async getByMessageId(messageId: string) {
    return this.messageRepo.findOne({ where: { messageId } });
  }

  async createMessage(data: Partial<FacebookMessageEntity>) {
    const msg = this.messageRepo.create(data);
    return this.messageRepo.save(msg);
  }

  async deleteMessage(id: number) {
    return this.messageRepo.delete(id);
  }

  async syncMessagesFromFacebook(
    userId: number,
    conversationId: number,
  ): Promise<number> {
    const conv = await this.conversationRepo.findOne({
      where: { id: conversationId },
      relations: ["channel"],
    });

    if (!conv) throw new NotFoundException("Conversation không tồn tại");

    const pageAccessToken =
      await this.channelsService.getAccessTokenForUserChannel(
        userId,
        conv.channelId,
      );

    const messages: any[] = [];
    let beforeCursor: string | undefined = undefined;
    let hasNext = true;

    while (hasNext) {
      try {
        const url = FACEBOOK_MESSAGES_ENDPOINT(conv.conversationId);
        const params: Record<string, any> = {
          access_token: pageAccessToken,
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
        console.error(
          "Lỗi khi gọi Facebook API:",
          error?.response?.data || error.message,
        );
        throw error;
      }
    }

    // Lưu các message nếu chưa tồn tại
    let synced = 0;

    for (const msg of messages) {
      const exists = await this.messageRepo.findOne({
        where: { messageId: msg.id },
      });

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
          direction: msg.from?.id === conv.psid ? "inbound" : "outbound",
        });

        await this.messageRepo.save(newMsg);
        synced++;
      }
    }

    return synced;
  }

  async handleSendMessage(user: User, dto: SendFacebookMessageDto) {
    const { id: userId, username } = user;
    const { psid, message, conversationId, channelId } = dto;

    // Lấy channel + accessToken xác thực user có quyền
    const channel: Channel = await this.channelsService.getById(
      userId,
      channelId,
    );
    const accessToken = channel.accountChannels?.find(
      (ac) => ac.userId === userId,
    )?.accessToken;

    if (!accessToken) {
      throw new NotFoundException(
        "Không tìm thấy pageAccessToken cho user/channel",
      );
    }

    // Gửi message tới Facebook
    const fbResponse = await this.sendToFacebook(psid, message, accessToken);

    // Lưu vào DB nếu gửi thành công
    const newMsg = this.messageRepo.create({
      messageId: fbResponse.message_id,
      conversationId,
      channelId,
      senderPsid: psid,
      senderName: username,
      message,
      attachments: null,
      sentAt: new Date(),
      fromInternal: true,
      internalUserId: userId,
      direction: "outbound",
    });

    await this.messageRepo.save(newMsg);

    return { success: true, messageId: fbResponse.message_id };
  }

  private async sendToFacebook(
    psid: string,
    message: string,
    accessToken: string,
  ) {
    const payload = {
      recipient: { id: psid },
      message: { text: message },
    };

    const params = { access_token: accessToken };

    try {
      const response = await firstValueFrom(
        this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
          params,
        }),
      );

      return response.data;
    } catch (error) {
      console.error(
        "Gửi Facebook thất bại:",
        error?.response?.data || error.message,
      );
      throw new BadRequestException("Không thể gửi tin nhắn Facebook");
    }
  }

  
}
