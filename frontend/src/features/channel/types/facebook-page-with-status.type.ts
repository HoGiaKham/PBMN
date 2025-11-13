import { ChannelWebhookStatusEnum, ChannelSyncStatusEnum } from "@/lib/shared/enums"
import { FacebookPage } from "@/features/facebook/types"

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: string
  webhookStatus?: ChannelWebhookStatusEnum
  syncStatus?: ChannelSyncStatusEnum
  lastSyncedAt?: Date
  isConnected?: boolean
  initialConnected?: boolean
}
