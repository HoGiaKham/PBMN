export interface ConnectFacebookPageDto {
  accountId: number
  id: string
  name: string
  accessToken: string
  category: string
  pictureUrl?: string
  tasks?: string[]
  businessId?: string
  businessName?: string
  isConnected?: boolean
  initialConnected?: boolean
}
