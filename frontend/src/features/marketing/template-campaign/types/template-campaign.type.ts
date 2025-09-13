import { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"

export interface TemplateCampaign {
  id: number
  userId: number
  name: string
  config: {
    campaign: FacebookCampaign
    adset: FacebookAdset
    ad: FacebookAd
  }
  createdAt: string
  updatedAt: string
}
