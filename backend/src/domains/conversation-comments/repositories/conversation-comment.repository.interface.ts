import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationCommentEntity } from "../entities/conversation-comment.entity";

/**
 * Interface cho Conversation Comment Repository
 * Extends base repository và thêm các methods specific cho comments
 */
export interface IConversationCommentRepository
  extends IBaseRepository<ConversationCommentEntity> {
  /**
   * Tìm tất cả comments của một conversation
   */
  findByConversationId(
    conversationId: string,
  ): Promise<ConversationCommentEntity[]>;

  /**
   * Xóa tất cả comments của một conversation
   */
  deleteByConversationId(conversationId: string): Promise<number>;

  /**
   * Tạo comment mới và trả về với creator info
   */
  createWithCreator(
    data: Partial<ConversationCommentEntity>,
  ): Promise<ConversationCommentEntity>;
}

export { ConversationCommentRepositoryToken } from "src/shared/tokens/di.tokens";
