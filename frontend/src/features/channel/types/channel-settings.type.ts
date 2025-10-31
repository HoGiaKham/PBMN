import { QuickReplyTemplate } from "@/features/conversation-quick-reply-template"
import { Tag } from "@/features/conversation-tags/types/tag.types"

/**
 * Settings của 1 channel
 * Bao gồm tags và quick reply templates
 */
export interface ChannelSettingsDto {
  channelId: number
  tags: Tag[]
  quickTemplateMessages: QuickReplyTemplate[]
  users: ChannelUser[]
}

export interface ChannelUser {
  id: number
  fullName: string
}
