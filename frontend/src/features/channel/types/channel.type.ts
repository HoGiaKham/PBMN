import { User } from "@/features/user/types"
import { AccountChannel } from "./account-channel.type"
import { ChannelProviderEnum } from "./enums/channel-provider.enum"
import { ChannelWebhookStatusEnum } from "./enums/channel-webhook-status.enum"

export interface Channel {
  id: number
  accountId: number
  userId: number
  user?: User
  providerId: string
  providerName: string
  providerCategory?: string
  provider: ChannelProviderEnum
  accountChannels?: AccountChannel[]
  webhookStatus?: ChannelWebhookStatusEnum
  name?: string
  picture?: string
  createdAt: Date
  updatedAt: Date
}
