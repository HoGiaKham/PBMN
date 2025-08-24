import {
  BidStrategy,
  BillingEvent,
  CampaignObjective,
  DestinationType,
  FacebookAdCreative,
  FacebookLinkData,
  FacebookVideoData,
  OptimizationGoal,
  PromotedObject,
} from '@/features/facebook/types'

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
  campaignName: string
  campaignObjective: CampaignObjective

  /** Nhóm quảng cáo */
  adsetName: string
  adsetDailyBudget: number
  adsetStartTime?: string
  adsetEndTime?: string
  adsetGeoCountries?: string[]
  adsetAgeMin?: number
  adsetAgeMax?: number
  adsetGenders?: number[]
  adsetDestinationType?: DestinationType
  adsetOptimizationGoal?: OptimizationGoal
  adsetBillingEvent?: BillingEvent
  adsetBidStrategy?: BidStrategy

  // PromotedObject
  adsetPromotedObject?: PromotedObject

  /** Quảng cáo */
  adName: string
  adPostId?: string
  adPageId?: string
  adPageAccessToken?: string
  adMessage?: string
  adLinkDescription?: string
  adLink?: string
  adPublishPost?: boolean

  /** ad creative */
  adCreative?: FacebookAdCreative
  // adCreativeName: string
  // adCreativeObjectStorySpecPageId?: string
  // adCreativeObjectStorySpecInstagramActorId?: string
  // adCreativeObjectStorySpecVideoData?: FacebookVideoData
  // adCreativeObjectStorySpecLinkData?: FacebookLinkData
}
