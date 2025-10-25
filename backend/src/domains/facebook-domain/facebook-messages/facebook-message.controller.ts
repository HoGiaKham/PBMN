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
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookMessageService } from "./facebook-message.service";
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { FacebookMessageEntity } from "./entities/facebook-message.entity";
import { SendFacebookMessageDto } from "./dto/send-facebook-message.dto";
import { SendReceiptTemplateDto } from "./dto/send-receipt-template.dto";
import { GetMessagesDto } from "./dto/get-messages.dto";
import { User } from "src/domains/users/entities/user.entity";
import { ChannelsService } from "src/domains/channels/channels.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/messages")
export class FacebookMessageController {
  constructor(
    private readonly facebookMessageService: FacebookMessageService,
    private readonly channelsService: ChannelsService,
  ) {}

  // GET /facebook/messages/conversation/:conversationId
  @Get("conversation/:conversationId")
  async getByConversation(
    @Param("conversationId") conversationId: number,
    @Query() query: GetMessagesDto,
  ): Promise<{ messages: FacebookMessageEntity[]; hasMore: boolean }> {
    return this.facebookMessageService.getMessagesByConversationPaginated(
      conversationId,
      query.limit,
      query.cursor,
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
  ): Promise<FacebookMessageEntity | null> {
    return this.facebookMessageService.createMessage(body);
  }

  // DELETE /facebook/messages/:id
  @Delete(":id")
  async remove(@Param("id") id: number) {
    return this.facebookMessageService.deleteMessage(id);
  }

  // POST /facebook/messages/upload-attachments
  // Upload files lên Facebook, nhận attachment IDs
  @Post("upload-attachments/:channelId")
  @UseInterceptors(FilesInterceptor("files", 10))
  async uploadAttachments(
    @CurrentUserId() userId: number,
    @Param("channelId") channelId: number,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    try {
      // Lấy channel và access token
      const channel = await this.channelsService.getById(userId, channelId);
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

      // Upload từng file lên Facebook và lưu cả type
      const attachments: Array<{ id: string; type: string }> = [];
      for (const file of files) {
        const attachment =
          await this.facebookMessageService.uploadAttachmentToFacebook(
            file,
            channel.providerId, // pageId
            accessToken,
          );
        attachments.push(attachment);
      }

      return { 
        success: true, 
        message: "Upload attachments thành công",
        attachments 
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || "Upload attachments thất bại",
        errorCode: error.code || "UPLOAD_ATTACHMENTS_FAILED",
        statusCode: error.status || 500,
        details: error.response?.error || undefined,
        timestamp: new Date().toISOString(),
      };
    }
  }

  // POST /facebook/messages/send
  @Post("send")
  async sendMessage(
    @CurrentUserInfo() user: User,
    @Body() dto: SendFacebookMessageDto,
  ) {
    return this.facebookMessageService.handleSendMessage(user, dto);
  }

  // POST /facebook/messages/send-receipt
  @Post("send-receipt")
  async sendReceiptTemplate(
    @CurrentUserInfo() user: User,
    @Body() dto: SendReceiptTemplateDto,
  ) {
    return this.facebookMessageService.handleSendReceiptTemplate(user, dto);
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
