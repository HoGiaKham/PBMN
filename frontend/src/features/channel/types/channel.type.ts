import { User } from "@/features/user/types"
import { ChannelProviderEnum } from "@/lib/shared/enums"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { AccountChannel } from "./account-channel.type"

export interface Channel extends IdentifiableEntity, TimestampedEntity {
  userId: string
  user?: User
  providerId: string
  providerName: string
  providerCategory?: string
  provider: ChannelProviderEnum
  accountChannels?: AccountChannel[]
  name?: string
  picture?: string
}
