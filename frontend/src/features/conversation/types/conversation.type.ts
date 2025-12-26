import type { Tag } from "@/features/conversation-tags"
import type { PhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"

export interface SeenByUser {
  userId: string
  userName: string
  fullName: string
  seenAt: string
}

export interface AssignedUser {
  id: string
  fullName: string
}

export interface FacebookConversation {
  id: string
  conversationId: string
  psid: string
  userName?: string
  snippet?: string
  lastMessageAt?: string
  channelId: string
  unreadCount: number
  isRead: boolean
  seenBy?: SeenByUser[]
  direction: "inbound" | "outbound"
  conversationType: "inbox" | "comment"
  lastInboundMessageAt?: string
  phoneNumbers?: PhoneNumberVariants
  createdAt: string
  updatedAt: string
  tags?: Tag[]
  profilePictureUrl?: string
  assignedUserId?: string
  assignedByUserId?: string
  assignedUser?: AssignedUser
  assignedByUser?: AssignedUser
  metadata?: any
  referral?: { adId: string; postId: string; source: string }[]
  isBlocked?: boolean
}
