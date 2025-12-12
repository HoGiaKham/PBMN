import type { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"

export interface QuickAdsDto {
  /** meta */
  internalAccountId: string
  internalAdChannelId: string
  adAccountId: string

  /** Chiến dịch */
  campaign: FacebookCampaign

  /** Nhóm quảng cáo */
  adset: FacebookAdset

  /** Quảng cáo */
  ad: FacebookAd
}
