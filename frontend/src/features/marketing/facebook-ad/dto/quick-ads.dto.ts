// import { BidStrategy, BillingEvent, CampaignObjective, DestinationType, FacebookObjectStorySpec, OptimizationGoal, PromotedObject } from '@/features/facebook/types'

// // Tùy bạn đang hỗ trợ objective nào có thể mở rộng thêm

// export interface CampaignDto {
//   name: string
//   objective: CampaignObjective
// }

// export interface AdsetDto {
//   name: string
//   dailyBudget: number
//   startTime?: string
//   endTime?: string
//   geoCountries?: string[]
//   ageMin?: number
//   ageMax?: number
//   genders?: number[]
//   destinationType?: DestinationType
//   optimizationGoal?: OptimizationGoal
//   billingEvent?: BillingEvent
//   bidStrategy?: BidStrategy
//   promotedObject?: PromotedObject
// }

// export interface AdDto {
//   name: string
//   postId?: string
//   pageId?: string
//   pageAccessToken?: string
//   message?: string
//   link?: string
//   publishPost?: boolean
// }

// export interface AdCreativeDto {
//   name: string
//   objectStorySpec: FacebookObjectStorySpec
// }

// export interface QuickAdsDto {
//   internalAccountId: number // id tài khoản nội bộ table account để backend map token
//   internalAdChannelId: number // id kênh nội bộ table ad_channel để backend map token
//   adAccountId: string
//   campaign: CampaignDto
//   adset: AdsetDto
//   ad: AdDto
//   adCreative: AdCreativeDto
// }
import {
  BidStrategy,
  BillingEvent,
  CampaignObjective,
  DestinationType,
  FacebookObjectStorySpec,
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

  /** campaign */
  campaignName: string
  campaignObjective: CampaignObjective

  /** adset */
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
  adsetPromotedObject?: PromotedObject

  /** ad */
  adName: string
  adPostId?: string
  adPageId?: string
  adPageAccessToken?: string
  adMessage?: string
  adLink?: string
  adPublishPost?: boolean

  /** ad creative */
  adCreativeName: string
  adCreativeObjectStorySpec?: FacebookObjectStorySpec
}
