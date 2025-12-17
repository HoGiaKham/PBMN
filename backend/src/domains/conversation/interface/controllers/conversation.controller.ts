import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { ConversationWithAdClicks } from "../../application/dtos/conversation-with-ad-clicks.dto";
import { MarkConversationAsUnreadUseCase } from "../../application/use-cases/mark-conversation-as-unread.usecase";
import { GetConversationMetadataUseCase } from "../../application/use-cases/get-conversation-metadata.usecase";
import { GetConversationByIdUseCase } from "../../application/use-cases/get-conversation-by-id.usecase";
import { SearchConversationsUseCase } from "../../application/use-cases/search-conversations.usecase";
import { MarkConversationAsReadUseCase } from "../../application/use-cases/mark-conversation-as-read.usecase";
import { AssignConversationUseCase } from "../../application/use-cases/assign-conversation.usecase";
import { UnassignConversationUseCase } from "../../application/use-cases/unassign-conversation.usecase";
import { ConversationEntity } from "../../domain/entities/conversation.entity";
import { ConversationMetadataResponseDto } from "../../application/dtos/conversation-metadata-response.dto";
import { GetConversationsSearchDto } from "../../application/dtos/get-conversations-search.dto";
import { AssignConversationDto } from "src/domains/facebook-domain/facebook-conversations/application/dto/assign-conversation.dto";
import { GetConversationByPsidUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/get-conversation-by-psid.usecase";

/**
 * Controller quản lý conversations
 */
@UseGuards(JwtAuthGuard)
@Controller("conversations")
export class ConversationController {
  constructor(
    private readonly getConversationByIdUseCase: GetConversationByIdUseCase,
    private readonly getConversationMetadataUseCase: GetConversationMetadataUseCase,
    private readonly markConversationAsUnreadUseCase: MarkConversationAsUnreadUseCase,
    private readonly markConversationAsReadUseCase: MarkConversationAsReadUseCase,
    private readonly searchConversationsUseCase: SearchConversationsUseCase,
    private readonly assignConversationUseCase: AssignConversationUseCase,
    private readonly unassignConversationUseCase: UnassignConversationUseCase,
    private readonly getConversationByPsidUseCase: GetConversationByPsidUseCase,
  ) { }

  /**
   * Tìm kiếm conversations
   * POST /conversations/search
   */
  @Post("search")
  async search(
    @CurrentUserId() userId: string,
    @Body() body: GetConversationsSearchDto,
  ): Promise<PaginatedResult<ConversationEntity>> {
    return this.searchConversationsUseCase.execute(userId, body);
  }

  /**
   * Lấy inbox preview từ PSID (optional - không bắt buộc)
   * GET /conversations/inbox-preview?psid=xxx&channelId=xxx
   * Phải đặt trước route :id để tránh conflict
   */
  @Get("inbox-preview")
  async getInboxPreview(
    @Query("psid") psid: string,
    @Query("channelId") channelId: string,
  ): Promise<ConversationEntity | null> {
    return this.getConversationByPsidUseCase.execute({
      psid,
      channelId,
      conversationType: "inbox",
    });
  }

  /**
   * Lấy conversation theo ID với các thông tin liên quan (ví dụ: conversation_ad_click)
   */
  @Get(":id")
  async getById(@Param("id") id: string): Promise<ConversationWithAdClicks> {
    return this.getConversationByIdUseCase.execute(id);
  }

  /**
   * Lấy metadata của conversation (ads, tasks và orders liên quan)
   */
  @Get(":id/metadata")
  async getMetadata(
    @Param("id") id: string,
    @Query("psid") psid?: string,
    @Query("conversationId") conversationId?: string,
  ): Promise<ConversationMetadataResponseDto> {
    return this.getConversationMetadataUseCase.execute(
      id,
      psid,
      conversationId,
    );
  }

  /**
   * Đánh dấu conversation đã đọc - reset unreadCount về 0
   * POST /conversations/:conversationId/mark-as-read
   */
  @Post(":conversationId/mark-as-read")
  async markAsRead(
    @CurrentUserId() userId: string,
    @Param("conversationId") conversationId: string,
  ): Promise<ConversationEntity> {
    return this.markConversationAsReadUseCase.execute(userId, conversationId);
  }

  /**
   * Đánh dấu conversation chưa đọc (set isRead = false)
   */
  @Patch(":id/mark-as-unread")
  async markAsUnread(@Param("id") id: string): Promise<ConversationEntity> {
    return this.markConversationAsUnreadUseCase.execute(id);
  }

  /**
   * Gán conversation cho user
   * POST /conversations/:conversationId/assign
   */
  @Post(":conversationId/assign")
  async assignConversation(
    @CurrentUserId() currentUserId: string,
    @Param("conversationId") conversationId: string,
    @Body() body: AssignConversationDto,
  ): Promise<HttpResult> {
    await this.assignConversationUseCase.execute(
      conversationId,
      body.userId,
      currentUserId,
    );
    return {
      success: true,
      message: "Conversation assigned successfully",
    };
  }

  /**
   * Bỏ gán conversation (unassign)
   * POST /conversations/:conversationId/unassign
   */
  @Post(":conversationId/unassign")
  async unassignConversation(
    @Param("conversationId") conversationId: string,
  ): Promise<HttpResult> {
    await this.unassignConversationUseCase.execute(conversationId);
    return {
      success: true,
      message: "Conversation unassigned successfully",
    };
  }
}
