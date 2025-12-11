import {
  ChannelWebhookStatusEnum,
  ChannelSyncStatusEnum,
  AccountChannelRole,
} from "@/lib/shared/enums"
import { FacebookPage } from "@/features/facebook/types"

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: string
  accountChannelId?: string
  webhookStatus?: ChannelWebhookStatusEnum
  syncStatus?: ChannelSyncStatusEnum
  lastSyncedAt?: Date
  isConnected?: boolean
  initialConnected?: boolean
  roles?: AccountChannelRole[]
}
