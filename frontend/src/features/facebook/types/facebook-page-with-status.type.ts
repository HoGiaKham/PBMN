import { ChannelWebhookStatusEnum } from "@/features/channel/types/enums/channel-webhook-status.enum"
import { FacebookPage } from "./facebook-page.type"

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: number
  webhookStatus?: ChannelWebhookStatusEnum
  isConnected?: boolean
  initialConnected?: boolean
}
