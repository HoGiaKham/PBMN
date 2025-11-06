import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationEntity } from "../entities/conversation.entity";

/**
 * Interface cho Conversation Repository
 * Extends base repository và thêm các methods specific cho conversations
 */
export interface IConversationRepository
  extends IBaseRepository<ConversationEntity> {
  /**
   * Tìm conversation theo ID với các relations
   */
  findByIdWithRelations(id: number): Promise<ConversationEntity | null>;
}

export const ConversationRepositoryToken = Symbol("IConversationRepository");
