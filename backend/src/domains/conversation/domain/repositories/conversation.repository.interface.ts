import { IBaseRepository } from "src/common/base/base.repository.interface";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { GetConversationsSearchDto } from "../../application/dto/get-conversations-search.dto";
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
  findByIdWithRelations(id: string): Promise<ConversationEntity | null>;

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
    timezone: string,
  ): Promise<PaginatedResult<ConversationEntity>>;
}

export { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
