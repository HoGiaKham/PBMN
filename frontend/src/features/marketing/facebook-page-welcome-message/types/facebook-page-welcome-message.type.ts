import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface PageWelcomeMessage extends IdentifiableEntity, TimestampedEntity {
  userId: string
  adChannelId: string
  name: string
  config: Record<string, any>
}
