import {
  ChannelWebhookStatusEnum,
  ChannelSyncStatusEnum,
  AccountChannelRole,
} from "@/lib/shared/enums"
import type { FacebookPage } from "@/features/facebook/types"

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: string
  accountChannelId?: string
  webhookStatus?: ChannelWebhookStatusEnum
  syncStatus?: ChannelSyncStatusEnum
  lastSyncedAt?: Date
  isConnected?: boolean
  initialConnected?: boolean
  roles?: AccountChannelRole[]
  dataset?: {
    data?: { id: string; name: string }[]
  }
}
