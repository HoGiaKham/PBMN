import {
  BidStrategy,
  BillingEvent,
  CampaignObjective,
  DestinationType,
  FacebookAdCreative,
  FacebookCampaign,
  FacebookTargeting,
  OptimizationGoal,
  PromotedObject,
} from "@/features/facebook/types"

/**
 * Bản phẳng của QuickAdsDto
 * - campaign.*  -> campaignName, campaignObjective
 * - adset.*     -> adsetName, adsetDailyBudget, ...
 * - ad.*        -> adName, adPostId, ...
 * - adCreative.*-> adCreativeName, adCreativeObjectStorySpec
 */
export interface QuickAdsDto {
  /** meta */
  internalAccountId: number
  internalAdChannelId: number
  adAccountId: string

  /** Chiến dịch */
  campaign?: FacebookCampaign
  campaignName: string
  campaignObjective: CampaignObjective

  /** Nhóm quảng cáo */
  adsetName: string
  adsetDailyBudget: number
  adsetStartTime?: string
  adsetEndTime?: string
  // adsetGeoCountries?: string[]
  // adsetAgeMin?: number
  // adsetAgeMax?: number
  // adsetGenders?: number[]
  targeting?: FacebookTargeting
  adsetDestinationType?: DestinationType
  adsetOptimizationGoal?: OptimizationGoal
  adsetBillingEvent?: BillingEvent
  adsetBidStrategy?: BidStrategy

  // PromotedObject
  adsetPromotedObject?: PromotedObject

  /** Quảng cáo */
  adName: string

  /** ad creative */
  adCreative?: FacebookAdCreative
}
