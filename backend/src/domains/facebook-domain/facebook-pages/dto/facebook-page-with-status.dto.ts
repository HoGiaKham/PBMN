import { ChannelWebhookStatusEnum } from "src/domains/channels/types/channel-webhook-status.enum";
import { ChannelSyncStatusEnum } from "src/domains/channels/types/enums/channel-sync-status.enum";
import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: number;
  webhookStatus?: ChannelWebhookStatusEnum;
  syncStatus?: ChannelSyncStatusEnum;
  syncMessage?: string | null;
  lastSyncedAt?: Date | null;
  isConnected?: boolean;
  initialConnected?: boolean;
}
