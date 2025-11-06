import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookMessageService } from "./facebook-message.service";
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { MessageEntity } from "./entities/message.entity";
import { SendFacebookMessageDto } from "./dto/send-facebook-message.dto";
import { SendReceiptTemplateDto } from "./dto/send-receipt-template.dto";
import { GetMessagesDto } from "./dto/get-messages.dto";
import { User } from "src/domains/users/entities/user.entity";
import { ChannelsService } from "src/domains/channels/channels.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook")
export class FacebookMessageController {
  constructor(
    private readonly facebookMessageService: FacebookMessageService,
    private readonly channelsService: ChannelsService,
  ) {}

  // GET /facebook/conversations/:conversationId/messages
  @Get("conversations/:conversationId/messages")
  async getByConversation(
    @Param("conversationId") conversationId: number,
    @Query() query: GetMessagesDto,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }> {
    return this.facebookMessageService.getMessagesByConversationPaginated(
      conversationId,
      query.limit,
      query.cursor,
    );
  }

  // GET /facebook/messages/:messageId
  @Get("messages/:messageId")
  async getByMessageId(
    @Param("messageId") messageId: string,
  ): Promise<MessageEntity | null> {
    return this.facebookMessageService.getByMessageId(messageId);
  }

  // POST /facebook/message
  @Post("messages")
  async create(
    @Body() body: Partial<MessageEntity>,
  ): Promise<MessageEntity | null> {
    return this.facebookMessageService.createMessage(body);
  }

  // DELETE /facebook/messages/:id
  @Delete("messages/:id")
  async remove(@Param("id") id: number) {
    return this.facebookMessageService.deleteMessage(id);
  }

  // POST /facebook/messages/send
  @Post("messages/send")
  async sendMessage(
    @CurrentUserInfo() user: User,
    @Body() dto: SendFacebookMessageDto,
  ) {
    return this.facebookMessageService.handleSendMessage(user, dto);
  }

  // POST /facebook/messages/send-receipt
  @Post("messages/send-receipt")
  async sendReceiptTemplate(
    @CurrentUserInfo() user: User,
    @Body() dto: SendReceiptTemplateDto,
  ) {
    return this.facebookMessageService.handleSendReceiptTemplate(user, dto);
  }

  // POST /facebook/messages/sync/:conversationId
  @Post("messages/sync/:conversationId")
  async syncConversationMessages(
    @CurrentUserId() userId: number,
    @Param("conversationId") conversationId: number,
  ) {
    try {
      const result = await this.facebookMessageService.syncMessagesFromFacebook(
        userId,
        conversationId,
      );
      return { success: true, synced: result };
    } catch (err) {
      throw new HttpException(err.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
