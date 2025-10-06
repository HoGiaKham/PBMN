import { AccountAdChannel } from "./account-ad-channel.type"
import { AdChannelProviderEnum } from "./enums/ad-channel-provider.enum"
import { AdChannelStatusEnum } from "./enums/ad-channel-status.enum"
import { ChannelWebhookStatusEnum } from "./enums/channel-webhook-status.enum"

export interface AdChannel {
  id: number
  accountId: number
  provider: AdChannelProviderEnum
  adProviderId: string
  adProviderName: string
  status: AdChannelStatusEnum
  webhookStatus: ChannelWebhookStatusEnum
  accountAdChannels: AccountAdChannel[]
  createdAt: Date
  updatedAt: Date
}
