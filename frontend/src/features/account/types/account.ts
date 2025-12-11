import { AccountProvider } from "@/lib/shared/enums"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface Account extends IdentifiableEntity, TimestampedEntity {
  provider: AccountProvider
  providerAccountId: string
  providerAccountName?: string
  providerAccountEmail?: string
  providerAccountAvatarUrl?: string

  accountUsers: {
    accessToken?: string
    refreshToken?: string
    expiresAt?: Date
  }[]
}
