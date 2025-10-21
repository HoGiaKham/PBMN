import { ChannelWebhookStatusEnum } from "@/features/channel/types/enums/channel-webhook-status.enum"
import { FacebookPage } from "./facebook-page.type"

export type ChannelSyncStatusEnum = "PENDING" | "SYNCING" | "SUCCESS" | "FAILED"

export interface FacebookPageWithStatus extends FacebookPage {
  channelId?: number
  webhookStatus?: ChannelWebhookStatusEnum
  syncStatus?: ChannelSyncStatusEnum
  syncMessage?: string
  lastSyncedAt?: Date
  isConnected?: boolean
  initialConnected?: boolean
}
