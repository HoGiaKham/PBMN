import { Tag } from "@/features/conversation-tags"

export interface FacebookConversation {
  id: number
  conversationId: string
  psid: string
  userName?: string
  snippet?: string
  lastMessageAt?: string
  channelId: number
  unreadCount: number
  isRead: boolean
  isArchived: boolean
  createdAt: string
  updatedAt: string
  tags?: Tag[] // Tags gắn với conversation
}
