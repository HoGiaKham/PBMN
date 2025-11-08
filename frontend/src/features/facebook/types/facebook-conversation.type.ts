import { Tag } from "@/features/conversation-tags"

export interface SeenByUser {
  userId: number
  userName: string
  fullName: string
  seenAt: string
}

export interface AssignedUser {
  id: number
  fullName: string
}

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
  seenBy?: SeenByUser[]
  direction: "inbound" | "outbound"
  conversationType: "inbox" | "comment"
  lastInboundMessageAt?: string
  phoneNumbers?: string[]
  createdAt: string
  updatedAt: string
  tags?: Tag[] // Tags gắn với conversation
  profilePictureUrl?: string // Cached từ Facebook API
  assignedUserId?: number // User được assign (ID)
  assignedByUserId?: number // User đi assign (ID)
  assignedUser?: AssignedUser // User được assign (full info)
  assignedByUser?: AssignedUser // User đi assign (full info)
  metadata?: any // Metadata được truyền vào khi select conversation
  referral?: { adId: string; postId: string, source: string }[]
}
