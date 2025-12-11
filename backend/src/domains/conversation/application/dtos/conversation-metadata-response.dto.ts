import { ConversationAdClickEntity } from "src/domains/conversation-ad-clicks/entities/conversation-ad-click.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";

/**
 * DTO response cho conversation metadata
 * Trả về danh sách ads, tasks và orders liên quan đến conversation
 */
export class ConversationMetadataResponseDto {
  /**
   * Danh sách conversation ad clicks liên quan đến psid của conversation
   */
  ads: ConversationAdClickEntity[];

  /**
   * Danh sách telesales tasks liên quan đến conversationId hoặc psid
   */
  tasks: TelesalesTaskEntity[];

  /**
   * Danh sách orders liên quan đến conversation (tìm qua orderId trong tasks)
   */
  orders: OrderEntity[];
}


