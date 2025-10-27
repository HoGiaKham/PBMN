import { Tag } from "@/features/conversation-tags/types/tag.types"
import { QuickReplyTemplate } from "@/features/conversation-quick-reply-template/dto/quick-reply-template.dto"

/**
 * Settings của 1 channel
 * Bao gồm tags và quick reply templates
 */
export interface ChannelSettingsDto {
  channelId: number
  tags: Tag[]
  quickTemplateMessages: QuickReplyTemplate[]
}

