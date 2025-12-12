import {
  AdChannelProviderEnum,
  AdChannelStatusEnum,
  ChannelWebhookStatusEnum,
} from "@/lib/shared/enums"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { AccountAdChannel } from "./account-ad-channel.type"

export interface AdChannel extends IdentifiableEntity, TimestampedEntity {
  accountId: string
  provider: AdChannelProviderEnum
  adProviderId: string
  adProviderName: string
  status: AdChannelStatusEnum
  webhookStatus: ChannelWebhookStatusEnum
  accountAdChannels: AccountAdChannel[]
}
