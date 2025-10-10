import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationCommentEntity } from "../entities/conversation-comment.entity";

/**
 * Interface cho Conversation Comment Repository
 * Extends base repository và thêm các methods specific cho comments
 */
export interface IConversationCommentRepository extends IBaseRepository<ConversationCommentEntity> {
  /**
   * Tìm tất cả comments của một conversation
   */
  findByConversationId(conversationId: number): Promise<ConversationCommentEntity[]>;

  /**
   * Xóa tất cả comments của một conversation
   */
  deleteByConversationId(conversationId: number): Promise<number>;
}

export const ConversationCommentRepositoryToken = Symbol("IConversationCommentRepository");

