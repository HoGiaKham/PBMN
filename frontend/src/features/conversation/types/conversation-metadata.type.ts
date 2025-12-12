import type { Order } from "@/features/orders"
import type { TelesalesTask } from "@/features/telesales/types"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

/**
 * Conversation Ad Click - Thông tin về quảng cáo mà user đã click
 */
export interface ConversationAdClick extends IdentifiableEntity, TimestampedEntity {
  psid: string
  channelId: string
  adId: string
  source: string
  postId?: string | null
  adTitle?: string | null
  videoUrl?: string | null
  photoUrl?: string | null
  timestamp: string | Date
}

/**
 * Conversation Metadata - Metadata của conversation bao gồm ads, tasks và orders
 */
export interface ConversationMetadata {
  /**
   * Danh sách conversation ad clicks liên quan đến psid của conversation
   */
  ads: ConversationAdClick[]

  /**
   * Danh sách telesales tasks liên quan đến conversationId hoặc psid
   */
  tasks: TelesalesTask[]

  /**
   * Danh sách orders liên quan đến conversation (tìm qua orderId trong tasks)
   */
  orders: Order[]
}
