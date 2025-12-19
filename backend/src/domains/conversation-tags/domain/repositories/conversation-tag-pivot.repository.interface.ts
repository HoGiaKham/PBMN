import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationTagPivotEntity } from "../entities/conversation-tag-pivot.entity";

/**
 * Interface cho Conversation-Tag Pivot Repository
 * Quản lý quan hệ giữa conversation và tag
 */
export interface IConversationTagPivotRepository
  extends IBaseRepository<ConversationTagPivotEntity> {
  /**
   * Lấy tất cả tags của một conversation
   */
  findByConversationId(
    conversationId: string,
  ): Promise<ConversationTagPivotEntity[]>;

  /**
   * Tìm quan hệ conversation-tag cụ thể
   */
  findByConversationIdAndTagId(
    conversationId: string,
    tagId: string,
  ): Promise<ConversationTagPivotEntity | null>;

  /**
   * Xóa tất cả tags của một conversation
   */
  deleteByConversationId(conversationId: string): Promise<number>;

  /**
   * Xóa một tag khỏi conversation
   */
  deleteByConversationIdAndTagId(
    conversationId: string,
    tagId: string,
  ): Promise<boolean>;
}

export { ConversationTagPivotRepositoryToken } from "src/shared/tokens/di.tokens";
