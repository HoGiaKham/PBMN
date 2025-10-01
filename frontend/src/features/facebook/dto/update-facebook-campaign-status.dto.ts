export interface UpdateFacebookCampaignStatusDto {
  accountId: number

  adChannelId: number

  providerAdChannelId: string

  requestId: string

  status: "ACTIVE" | "PAUSED" | "DELETED"

  accessToken?: string
}
