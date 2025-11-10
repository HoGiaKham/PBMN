import { FindOptionsWhere } from "typeorm";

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

  /**
   * Upsert conversation theo điều kiện tùy biến (vd: psid, conversationId, conversationType)
   * Nếu tìm thấy record thỏa điều kiện thì cập nhật, ngược lại tạo mới.
   */
  upsertByConditions(
    where: FindOptionsWhere<ConversationEntity>,
    payload: Partial<ConversationEntity>,
  ): Promise<ConversationEntity>;
}

export const ConversationRepositoryToken = Symbol("IConversationRepository");
