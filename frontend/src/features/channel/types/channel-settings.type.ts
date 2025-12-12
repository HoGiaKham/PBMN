import type { QuickReplyTemplate } from "@/features/conversation-quick-reply-template"
import type { Tag } from "@/features/conversation-tags/types/tag.types"

/**
 * Settings của 1 channel
 * Bao gồm tags và quick reply templates
 */
export interface ChannelSettingsDto {
  channelId: string
  tags: Tag[]
  quickTemplateMessages: QuickReplyTemplate[]
  users: ChannelUser[]
}

export interface ChannelUser {
  id: string
  fullName: string
}
