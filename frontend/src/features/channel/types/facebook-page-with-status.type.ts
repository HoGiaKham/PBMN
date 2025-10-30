import { ChannelWebhookStatusEnum } from "@/features/channel/types/enums/channel-webhook-status.enum"
import { ChannelSyncStatusEnum } from "@/features/channel/types/enums/channel-sync-status.enum"
import { FacebookPage } from "@/features/facebook/types"

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: number
  webhookStatus?: ChannelWebhookStatusEnum
  syncStatus?: ChannelSyncStatusEnum
  lastSyncedAt?: Date
  isConnected?: boolean
  initialConnected?: boolean
}


