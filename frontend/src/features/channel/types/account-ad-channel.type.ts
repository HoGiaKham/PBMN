import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { AccountAdChannelRole } from "@/lib/shared/enums"

export interface AccountAdChannel extends IdentifiableEntity, TimestampedEntity {
  adChannelId: string
  accountId: string
  userId?: string
  isActive: boolean
  accessToken?: string
  roles?: AccountAdChannelRole[]
}
