import { FindOptionsWhere } from "typeorm";

import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationEntity } from "../entities/conversation.entity";
import { GetConversationsSearchDto } from "../../application/dtos/get-conversations-search.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

/**
 * Interface cho Conversation Repository
 * Extends base repository và thêm các methods specific cho conversations
 */
export interface IConversationRepository
  extends IBaseRepository<ConversationEntity> {
  /**
   * Tìm conversation theo ID với các relations
   */
  findByIdWithRelations(id: string): Promise<ConversationEntity | null>;

  /**
   * Upsert conversation theo điều kiện tùy biến (vd: psid, conversationId, conversationType)
   * Nếu tìm thấy record thỏa điều kiện thì cập nhật, ngược lại tạo mới.
   */
  upsertByConditions(
    where: FindOptionsWhere<ConversationEntity>,
    payload: Partial<ConversationEntity>,
  ): Promise<ConversationEntity>;

  /**
   * Bỏ gán conversation (unassign) - set assignedUserId và assignedByUserId về null
   */
  unassign(conversationId: string): Promise<void>;

  /**
   * Tìm kiếm conversations với các filter
   */
  search(
    userId: string,
    query: GetConversationsSearchDto,
  ): Promise<PaginatedResult<ConversationEntity>>;
}

export { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
