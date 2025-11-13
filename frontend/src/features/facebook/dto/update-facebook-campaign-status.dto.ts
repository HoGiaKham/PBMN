export interface UpdateFacebookCampaignStatusDto {
  accountId: string

  adChannelId: string

  providerAdChannelId: string

  requestId: string

  status: "ACTIVE" | "PAUSED" | "DELETED"

  accessToken?: string
}
