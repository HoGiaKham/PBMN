import { Channel } from "@/features/channel/types"

export interface GroupChannelChat {
  id: number
  name: string
  description?: string
  channels: Channel[]
  createdAt: string
  updatedAt: string
  channelMetadata?: Record<number, Channel>
}