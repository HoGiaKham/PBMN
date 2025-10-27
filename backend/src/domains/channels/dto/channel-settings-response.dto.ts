import { TagEntity } from "src/domains/conversation-tags/entities/tag.entity";
import { QuickReplyTemplateEntity } from "src/domains/quick-reply-template/entities/quick-reply-template.entity";

/**
 * DTO cho settings của 1 channel
 */
export class ChannelSettingsDto {
  channelId: number;
  tags: TagEntity[];
  quickTemplateMessages: QuickReplyTemplateEntity[];
}

/**
 * DTO cho response của channel settings
 * Record<channelId, settings> để frontend access O(1)
 */
export class ChannelSettingsResponseDto {
  settings: Record<number, ChannelSettingsDto>;
}

