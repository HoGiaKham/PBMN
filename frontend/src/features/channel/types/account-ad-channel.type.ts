
export interface AccountAdChannel {
  id: number
  adChannelId: number
  accountId: number
  userId?: number
  isActive: boolean
  accessToken?: string
  createdAt: Date
}
