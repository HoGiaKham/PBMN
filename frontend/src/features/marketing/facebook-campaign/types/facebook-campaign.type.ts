/**
 * TYPES CAMPAIGN (FE) — import từ shared
 */

import { FacebookResponse } from '@/features/facebook/types'
import {
  BidStrategy,
  BuyingType,
  CampaignObjective,
  EffectiveStatus,
  FacebookEntityBase,
  SpecialAdCategory,
} from '../../../facebook/types/facebook-base.type'
import { FacebookInsight } from '../../facebook-insights/types'

/** Trạng thái campaign do người dùng set */
export enum CampaignStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * Interface Campaign (FE) mapping từ Facebook API
 * Kế thừa field chung từ FacebookEntityBase<CampaignStatus>
 * + bổ sung field đặc thù campaign và insights.
 */
export interface FacebookCampaign extends FacebookEntityBase<CampaignStatus> {
  /** Mục tiêu chiến dịch */
  objective: CampaignObjective

  /** Kiểu mua quảng cáo / ngân sách */
  buying_type?: BuyingType

  /** Danh mục quảng cáo đặc biệt (có thể rỗng) */
  special_ad_categories?: SpecialAdCategory[]

  /** Quốc gia áp dụng hạn chế (ví dụ: ['US']) */
  special_ad_category_country?: string[]

  /** Chiến lược đấu giá (ghi đè nếu khác base) */
  bid_strategy?: BidStrategy | null

  /** Giới hạn chi tiêu (string cent) */
  spend_cap?: string | null

  /** Thời điểm kết thúc chạy (ISO 8601) */
  stop_time?: string | null

  /** ID campaign nguồn nếu sao chép */
  source_campaign_id?: string | null

  /** Insights trả về từ API nếu có gọi kèm */
  insights?: FacebookResponse<FacebookInsight>

  /** Trạng thái thực tế (kế thừa từ base nhưng export để FE dễ import) */
  effective_status?: EffectiveStatus
}
