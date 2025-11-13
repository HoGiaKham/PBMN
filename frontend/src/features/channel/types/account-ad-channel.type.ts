import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface AccountAdChannel extends IdentifiableEntity, TimestampedEntity {
  adChannelId: string
  accountId: string
  userId?: string
  isActive: boolean
  accessToken?: string
}
