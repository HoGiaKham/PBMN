export interface GetChannelsParams {
  accountId?: string
  isActive?: boolean
}

export interface GetAllowedChannelsParams {
  accountId: string | null
  adChannelId: string | null
}
