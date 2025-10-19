/**
 * Conversation Comment type
 * Internal comments - chỉ hiển thị cho internal users
 */
export interface ConversationComment {
  id: number
  conversationId: number
  content: string
  createdBy: number
  creator?: {
    id: number
    username: string
    fullName?: string
  }
  createdAt: string
  updatedAt: string
}

