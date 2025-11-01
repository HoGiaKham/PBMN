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
    conversationId: number,
  ): Promise<ConversationTagPivotEntity[]>;

  /**
   * Tìm quan hệ conversation-tag cụ thể
   */
  findByConversationIdAndTagId(
    conversationId: number,
    tagId: number,
  ): Promise<ConversationTagPivotEntity | null>;

  /**
   * Xóa tất cả tags của một conversation
   */
  deleteByConversationId(conversationId: number): Promise<number>;

  /**
   * Xóa một tag khỏi conversation
   */
  deleteByConversationIdAndTagId(
    conversationId: number,
    tagId: number,
  ): Promise<boolean>;
}

export const ConversationTagPivotRepositoryToken = Symbol(
  "IConversationTagPivotRepository",
);
