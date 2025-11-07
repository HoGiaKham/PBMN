export interface AccountChannel {
  id: number
  channelId: number
  accountId: number
  userId?: number
  isActive: boolean
  accessToken?: string
  tasks?: string[]
  businessId?: string
  businessName?: string
  createdAt?: Date
  updatedAt?: Date
}
