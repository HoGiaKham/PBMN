import { ChannelWebhookStatusEnum } from "src/domains/channels/types/channel-webhook-status.enum";
import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: number;
  webhookStatus?: ChannelWebhookStatusEnum;
  isConnected?: boolean;
  initialConnected?: boolean;
}
