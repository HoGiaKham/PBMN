import type { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"

export type CampaignChildrenResult = {
  campaign: FacebookCampaign
  adsets: FacebookAdset[]
  ads: FacebookAd[]
  adsByAdset: Record<string, FacebookAd[]>
}

export interface GetCampaignChildrenParams {
  internalAccountId: string
  internalChannelId: string
  campaignId: string
  adsetFields?: string
  adFields?: string
}
