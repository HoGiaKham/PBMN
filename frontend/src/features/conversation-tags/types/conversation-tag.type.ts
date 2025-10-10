/**
 * Conversation Tag type
 */
export interface ConversationTag {
  id: number
  conversationId: number
  tagName: string
  color?: string
  createdBy?: number
  creator?: {
    id: number
    username: string
    fullName?: string
  }
  createdAt: string
  updatedAt: string
}

