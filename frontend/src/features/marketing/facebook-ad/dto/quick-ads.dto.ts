import { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"

export interface QuickAdsDto {
  /** meta */
  internalAccountId: number
  internalAdChannelId: number
  adAccountId: string

  /** Chiến dịch */
  campaign: FacebookCampaign

  /** Nhóm quảng cáo */
  adset: FacebookAdset

  /** Quảng cáo */
  ad: FacebookAd
}
