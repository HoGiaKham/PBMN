import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { GetMessagesDto } from "src/domains/facebook-domain/facebook-messages/application/dto/get-messages.dto";
import { SendReceiptTemplateDto } from "src/domains/facebook-domain/facebook-messages/application/dto/send-receipt-template.dto";
import { SyncMessagesFromFacebookUseCase } from "src/domains/facebook-domain/facebook-messages/application/use-cases/sync-messages-from-facebook.usecase";
import { User } from "src/domains/users/domain/entities/user.entity";
import { SendMessageDto } from "../../application/dto/send-message.dto";
import { GetMessagesByConversationPaginatedUseCase } from "../../application/use-cases/get-messages-by-conversation-paginated.usecase";
import { SendMessageUseCase } from "../../application/use-cases/send-message.usecase";
import { SendReceiptTemplateUseCase } from "../../application/use-cases/send-receipt-template.usecase";
import { MessageEntity } from "../../domain/entities/message.entity";

@UseGuards(JwtAuthGuard)
@Controller("messages")
export class MessageController {
  constructor(
    private readonly syncMessagesFromFacebookUseCase: SyncMessagesFromFacebookUseCase,
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly sendReceiptTemplateUseCase: SendReceiptTemplateUseCase,
    private readonly getMessagesByConversationPaginatedUseCase: GetMessagesByConversationPaginatedUseCase,
  ) { }

  // GET /messages/conversations/:conversationId
  @Get("conversations/:conversationId")
  async getByConversation(
    @Param("conversationId") conversationId: string,
    @Query() query: GetMessagesDto,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }> {
    return this.getMessagesByConversationPaginatedUseCase.execute(
      conversationId,
      query.limit,
      query.cursor,
    );
  }

  // POST /messages/send
  @Post("send")
  async sendMessage(
    @CurrentUserInfo() user: User,
    @Body() dto: SendMessageDto,
  ) {
    // Route to appropriate provider usecase based on provider field
    if (dto.provider === "facebook") {
      return this.sendMessageUseCase.execute(user, dto);
    }

    throw new Error(`Unsupported provider: ${dto.provider}`);
  }

  // POST /messages/send-receipt
  @Post("send-receipt")
  async sendReceiptTemplate(
    @CurrentUserInfo() user: User,
    @Body() dto: SendReceiptTemplateDto,
  ) {
    return this.sendReceiptTemplateUseCase.execute(user, dto);
  }

  // POST /messages/sync/:conversationId
  @Post("sync/:conversationId")
  async syncConversationMessages(
    @CurrentUserId() userId: string,
    @Param("conversationId") conversationId: string,
  ) {
    const result = await this.syncMessagesFromFacebookUseCase.execute(
      userId,
      conversationId,
    );
    return { success: true, synced: result.data?.synced };
  }
}
