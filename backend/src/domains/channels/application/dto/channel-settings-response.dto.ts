import { TagEntity } from "src/domains/conversation-tags/domain/entities/tag.entity";
import { QuickReplyTemplateEntity } from "src/domains/quick-reply-template/domain/entities/quick-reply-template.entity";
import { User } from "src/domains/users/domain/entities/user.entity";

/**
 * DTO cho settings của 1 channel
 */
export class ChannelSettingsDto {
  channelId: string;
  tags: TagEntity[];
  quickTemplateMessages: QuickReplyTemplateEntity[];
  users: Array<Pick<User, "id" | "fullName">>;
}

/**
 * DTO cho response của channel settings
 * Record<channelId, settings> để frontend access O(1)
 */
export class ChannelSettingsResponseDto {
  settings: Record<string, ChannelSettingsDto>;
}
