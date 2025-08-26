import { AccountProvider } from './account-provider'

export interface Account {
  id: number
  provider: AccountProvider
  providerAccountId: string
  providerAccountName?: string
  providerAccountEmail?: string
  providerAccountAvatarUrl?: string
  createdAt: Date
  updatedAt: Date

  accountUsers: {
    accessToken?: string
    refreshToken?: string
    expiresAt?: Date
  }[]
}
