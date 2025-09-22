import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookMessageService } from "./facebook-message.service";
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { FacebookMessageEntity } from "./entities/facebook-message.entity";
import { SendFacebookMessageDto } from "./dto/send-facebook-message.dto";
import { User } from "src/domains/users/entities/user.entity";

@UseGuards(JwtAuthGuard)
@Controller("facebook/messages")
export class FacebookMessageController {
  constructor(
    private readonly facebookMessageService: FacebookMessageService,
  ) {}

  // GET /facebook/messages/conversation/:conversationId
  @Get("conversation/:conversationId")
  async getByConversation(
    @Param("conversationId") conversationId: number,
  ): Promise<FacebookMessageEntity[]> {
    return this.facebookMessageService.getMessagesByConversation(
      conversationId,
    );
  }

  // GET /facebook/messages/:messageId
  @Get(":messageId")
  async getByMessageId(
    @Param("messageId") messageId: string,
  ): Promise<FacebookMessageEntity | null> {
    return this.facebookMessageService.getByMessageId(messageId);
  }

  // POST /facebook/message
  @Post()
  async create(
    @Body() body: Partial<FacebookMessageEntity>,
  ): Promise<FacebookMessageEntity> {
    return this.facebookMessageService.createMessage(body);
  }

  // DELETE /facebook/messages/:id
  @Delete(":id")
  async remove(@Param("id") id: number) {
    return this.facebookMessageService.deleteMessage(id);
  }

  // POST /facebook/messages/send
  @Post("send")
  async sendMessage(
    @CurrentUserInfo() user: User,
    @Body() dto: SendFacebookMessageDto,
  ) {
    return this.facebookMessageService.handleSendMessage(user, dto);
  }

  // POST /facebook/messages/sync/:conversationId
  @Post("sync/:conversationId")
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
