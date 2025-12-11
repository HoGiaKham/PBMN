import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

/**
 * Conversation Comment type
 * Internal comments - chỉ hiển thị cho internal users
 */
export interface ConversationComment extends IdentifiableEntity, TimestampedEntity {
  conversationId: string
  content: string
  createdBy: string
  creator?: {
    id: string
    username: string
    fullName?: string
  }
}
