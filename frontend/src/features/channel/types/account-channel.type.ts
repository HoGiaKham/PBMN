import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface AccountChannel extends IdentifiableEntity, TimestampedEntity {
  channelId: string
  accountId: string
  userId?: string
  isActive: boolean
  accessToken?: string
  tasks?: string[]
  businessId?: string
  businessName?: string
}
