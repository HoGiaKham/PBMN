export interface GetChannelsParams {
  accountId?: number
  isActive?: boolean
}

export interface GetAllowedChannelsParams {
  accountId: number | null;
  adChannelId: number | null
};
