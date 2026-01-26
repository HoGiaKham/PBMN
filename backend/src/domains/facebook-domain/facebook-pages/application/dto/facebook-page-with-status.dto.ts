import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { AccountChannelRole } from "src/domains/channels/application/shared/types/enums/account-channel-role.enum";
import { ChannelSyncStatusEnum } from "src/domains/channels/application/shared/types/enums/channel-sync-status.enum";
import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: string;
  accountChannelId?: string;
  roles?: AccountChannelRole[];
  webhookStatus?: ChannelWebhookStatusEnum;
  syncStatus?: ChannelSyncStatusEnum;
  lastSyncedAt?: Date | null;
  isConnected?: boolean;
  initialConnected?: boolean;
  dataset?: {
    data?: {
      id: string;
      name: string;
    }[];
  };
}
