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
import { CreateConversationCommentDto } from "../../application/dto/create-conversation-comment.dto";
import { UpdateConversationCommentDto } from "../../application/dto/update-conversation-comment.dto";
import { ConversationCommentEntity } from "../../domain/entities/conversation-comment.entity";
import { GetCommentsByConversationIdUseCase } from "../../application/use-cases/get-comments-by-conversation-id.usecase";
import { CreateCommentUseCase } from "../../application/use-cases/create-comment.usecase";
import { UpdateCommentUseCase } from "../../application/use-cases/update-comment.usecase";
import { DeleteCommentUseCase } from "../../application/use-cases/delete-comment.usecase";
import { DeleteCommentsByConversationIdUseCase } from "../../application/use-cases/delete-comments-by-conversation-id.usecase";

/**
 * Controller quản lý internal comments cho conversations
 * Comments chỉ hiển thị cho internal users, không gửi cho khách hàng
 */
@UseGuards(JwtAuthGuard)
@Controller("conversation-comments")
export class ConversationCommentsController {
  constructor(
    private readonly getCommentsByConversationIdUseCase: GetCommentsByConversationIdUseCase,
    private readonly createCommentUseCase: CreateCommentUseCase,
    private readonly updateCommentUseCase: UpdateCommentUseCase,
    private readonly deleteCommentUseCase: DeleteCommentUseCase,
    private readonly deleteCommentsByConversationIdUseCase: DeleteCommentsByConversationIdUseCase,
  ) {}

  /**
   * Lấy tất cả comments của một conversation
   * GET /conversation-comments/conversation/:conversationId
   */
  @Get("conversation/:conversationId")
  async getCommentsByConversation(
    @Param("conversationId") conversationId: string,
  ): Promise<ConversationCommentEntity[]> {
    return this.getCommentsByConversationIdUseCase.execute(conversationId);
  }

  /**
   * Tạo comment mới
   * POST /conversation-comments
   */
  @Post()
  async createComment(
    @CurrentUserId() userId: string,
    @Body() dto: CreateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    return this.createCommentUseCase.execute(userId, dto);
  }

  /**
   * Cập nhật comment (chỉ người tạo)
   * PUT /conversation-comments/:id
   */
  @Put(":id")
  async updateComment(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    return this.updateCommentUseCase.execute(userId, id, dto);
  }

  /**
   * Xóa comment (chỉ người tạo)
   * DELETE /conversation-comments/:id
   */
  @Delete(":id")
  async deleteComment(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    await this.deleteCommentUseCase.execute(userId, id);
    return { success: true };
  }

  /**
   * Xóa tất cả comments của một conversation
   * DELETE /conversation-comments/conversation/:conversationId
   */
  @Delete("conversation/:conversationId")
  async deleteAllComments(
    @Param("conversationId") conversationId: string,
  ): Promise<{ success: boolean }> {
    await this.deleteCommentsByConversationIdUseCase.execute(conversationId);
    return { success: true };
  }
}
