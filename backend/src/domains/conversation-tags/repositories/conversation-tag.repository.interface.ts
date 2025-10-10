import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationTagEntity } from "../entities/conversation-tag.entity";

/**
 * Interface cho Conversation Tag Repository
 * Extends base repository và thêm các methods specific cho tags
 */
export interface IConversationTagRepository extends IBaseRepository<ConversationTagEntity> {
  /**
   * Tìm tất cả tags của một conversation
   */
  findByConversationId(conversationId: number): Promise<ConversationTagEntity[]>;

  /**
   * Tìm tag theo conversationId và tagName
   */
  findByConversationIdAndName(
    conversationId: number,
    tagName: string,
  ): Promise<ConversationTagEntity | null>;

  /**
   * Xóa tất cả tags của một conversation
   */
  deleteByConversationId(conversationId: number): Promise<number>;
}

export const ConversationTagRepositoryToken = Symbol("IConversationTagRepository");

