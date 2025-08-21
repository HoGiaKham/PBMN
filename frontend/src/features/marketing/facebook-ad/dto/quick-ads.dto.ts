// Mirror DTO trên Nest, dùng cho client Next.js

import { CampaignObjective, DestinationType, OptimizationGoal } from '@/features/facebook/types'

// Tùy bạn đang hỗ trợ objective nào; có thể mở rộng thêm

export interface CampaignDto {
  name: string
  objective: CampaignObjective
}

export interface AdsetDto {
  name: string
  dailyBudget: number
  startTime?: string
  endTime?: string
  geoCountries?: string[]
  ageMin?: number
  ageMax?: number
  genders?: number[] // [1]=Nữ, [2]=Nam
  destinationType?: DestinationType;
  optimizationGoal?: OptimizationGoal;
}

export interface AdDto {
  name: string
  // Nếu có sẵn postId thì dùng luôn:
  postId?: string

  // Nếu chưa có postId → cần page + message/link (dùng khi mở rộng sau)
  pageId?: string
  pageAccessToken?: string
  message?: string
  link?: string
  publishPost?: boolean // default false
}

export interface QuickAdsDto {
  internalAccountId: number // id nội bộ để backend map token
  adAccountId: string // 
  campaign: CampaignDto
  adset: AdsetDto
  ad: AdDto // hiện API tạm mới dùng campaign+adset; giữ sẵn để mở rộng
}
