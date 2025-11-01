import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { ConversationCommentsService } from "./conversation-comments.service";
import { CreateConversationCommentDto } from "./dto/create-conversation-comment.dto";
import { UpdateConversationCommentDto } from "./dto/update-conversation-comment.dto";
import { ConversationCommentEntity } from "./entities/conversation-comment.entity";

/**
 * Controller quản lý internal comments cho conversations
 * Comments chỉ hiển thị cho internal users, không gửi cho khách hàng
 */
@UseGuards(JwtAuthGuard)
@Controller("conversation-comments")
export class ConversationCommentsController {
  constructor(private readonly commentsService: ConversationCommentsService) {}

  /**
   * Lấy tất cả comments của một conversation
   * GET /conversation-comments/conversation/:conversationId
   */
  @Get("conversation/:conversationId")
  async getCommentsByConversation(
    @Param("conversationId") conversationId: number,
  ): Promise<ConversationCommentEntity[]> {
    return this.commentsService.getCommentsByConversationId(conversationId);
  }

  /**
   * Tạo comment mới
   * POST /conversation-comments
   */
  @Post()
  async createComment(
    @CurrentUserId() userId: number,
    @Body() dto: CreateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    return this.commentsService.createComment(userId, dto);
  }

  /**
   * Cập nhật comment (chỉ người tạo)
   * PUT /conversation-comments/:id
   */
  @Put(":id")
  async updateComment(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
    @Body() dto: UpdateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    return this.commentsService.updateComment(userId, id, dto);
  }

  /**
   * Xóa comment (chỉ người tạo)
   * DELETE /conversation-comments/:id
   */
  @Delete(":id")
  async deleteComment(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
  ): Promise<{ success: boolean }> {
    await this.commentsService.deleteComment(userId, id);
    return { success: true };
  }

  /**
   * Xóa tất cả comments của một conversation
   * DELETE /conversation-comments/conversation/:conversationId
   */
  @Delete("conversation/:conversationId")
  async deleteAllComments(
    @Param("conversationId") conversationId: number,
  ): Promise<{ success: boolean }> {
    await this.commentsService.deleteCommentsByConversationId(conversationId);
    return { success: true };
  }
}
