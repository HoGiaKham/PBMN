import { Inject, Injectable } from "@nestjs/common";
import { ConversationCommentEntity } from "./entities/conversation-comment.entity";
import { CreateConversationCommentDto } from "./dto/create-conversation-comment.dto";
import { UpdateConversationCommentDto } from "./dto/update-conversation-comment.dto";
import { IConversationCommentRepository } from "./repositories/conversation-comment.repository.interface";
import { ConversationCommentRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  PermissionDeniedException,
  ResourceNotFoundException,
} from "src/common/exceptions";

/**
 * Service quản lý internal comments cho conversations
 *
 * Kiến trúc: Controller → Service → Repository
 * - Service chỉ chứa business logic
 * - Repository xử lý data access
 * - Không phụ thuộc trực tiếp vào TypeORM
 */
@Injectable()
export class ConversationCommentsService {
  constructor(
    @Inject(ConversationCommentRepositoryToken)
    private readonly commentRepository: IConversationCommentRepository,
  ) {}

  /**
   * Lấy tất cả comments của một conversation
   */
  async getCommentsByConversationId(
    conversationId: string,
  ): Promise<ConversationCommentEntity[]> {
    return this.commentRepository.findByConversationId(conversationId);
  }

  /**
   * Lấy một comment theo ID
   */
  async getCommentById(id: string): Promise<ConversationCommentEntity> {
    const comment = await this.commentRepository.findById(id);

    if (!comment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    return comment;
  }

  /**
   * Tạo comment mới
   */
  async createComment(
    userId: string,
    dto: CreateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    return this.commentRepository.createWithCreator({
      conversationId: dto.conversationId,
      content: dto.content,
      createdBy: userId,
    });
  }

  /**
   * Cập nhật comment
   * Chỉ cho phép người tạo comment được edit
   */
  async updateComment(
    userId: string,
    id: string,
    dto: UpdateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    const comment = await this.commentRepository.findById(id);

    if (!comment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    // Check quyền: chỉ người tạo mới được edit
    if (comment.createdBy !== userId) {
      throw new PermissionDeniedException("edit", "comment");
    }

    await this.commentRepository.update(id, { content: dto.content });

    const updatedComment = await this.commentRepository.findById(id);
    if (!updatedComment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    return updatedComment;
  }

  /**
   * Xóa comment
   * Chỉ cho phép người tạo comment được xóa
   */
  async deleteComment(userId: string, id: string): Promise<void> {
    const comment = await this.commentRepository.findById(id);

    if (!comment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    // Check quyền: chỉ người tạo mới được xóa
    if (comment.createdBy !== userId) {
      throw new PermissionDeniedException("delete", "comment");
    }

    const deleted = await this.commentRepository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException("Comment", id);
    }
  }

  /**
   * Xóa tất cả comments của một conversation
   */
  async deleteCommentsByConversationId(
    conversationId: string,
  ): Promise<number> {
    return this.commentRepository.deleteByConversationId(conversationId);
  }
}
