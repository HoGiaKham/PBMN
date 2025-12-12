import type { Channel } from "@/features/channel/types"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface GroupChannelChat extends IdentifiableEntity, TimestampedEntity {
  name: string
  channels: Channel[]
  channelMetadata?: Record<string, Channel>
}
