import type { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"

// DTO định nghĩa (có thể tách ra file riêng)
export interface TemplateCampaignDto {
  id?: string
  name: string
  config: {
    campaign: FacebookCampaign
    adset: FacebookAdset
    ad: FacebookAd
  }
}
