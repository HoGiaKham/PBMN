import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationOrderEntity } from "../entities/conversation-order.entity";

/**
 * Interface cho ConversationOrder Repository
 * Quản lý các đơn hàng từ conversations
 */
export interface IConversationOrderRepository extends IBaseRepository<ConversationOrderEntity> {
  /**
   * Lấy tất cả đơn hàng theo conversationId
   */
  findAllByConversationId(conversationId: string): Promise<ConversationOrderEntity[]>;

  /**
   * Lấy tất cả đơn hàng
   */
  findAllOrders(): Promise<ConversationOrderEntity[]>;
}

export const ConversationOrderRepositoryToken = Symbol("IConversationOrderRepository");
