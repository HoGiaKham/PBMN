/**
 * TYPES CAMPAIGN (FE) - import từ shared
 */

import type {
  BidStrategy,
  BuyingType,
  CampaignObjective,
  EffectiveStatus,
  FacebookMarketingBase,
  FacebookResponse,
  SpecialAdCategory,
} from "@/features/facebook/types"
import type { FacebookInsight } from "./facebook-insight"

/** Trạng thái campaign do người dùng set */
export enum CampaignStatus {
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  DELETED = "DELETED",
  ARCHIVED = "ARCHIVED",
}

/**
 * Interface Campaign (FE) mapping từ Facebook API
 * Kế thừa field chung từ FacebookEntityBase<CampaignStatus>
 * + bổ sung field đặc thù campaign và insights.
 */
export interface FacebookCampaign extends FacebookMarketingBase<CampaignStatus> {
  /** Mục tiêu chiến dịch */
  objective?: CampaignObjective

  /** Kiểu mua quảng cáo / ngân sách */
  buying_type?: BuyingType

  /** Danh mục quảng cáo đặc biệt (có thể rỗng) */
  special_ad_categories?: SpecialAdCategory[]

  /** Quốc gia áp dụng hạn chế (ví dụ: ['US']) */
  special_ad_category_country?: string[]

  /** Chiến lược đấu giá (ghi đè nếu khác base) */
  bid_strategy?: BidStrategy

  /** Giới hạn chi tiêu (string cent) */
  spend_cap?: string

  /** Thời điểm kết thúc chạy (ISO 8601) */
  stop_time?: string

  /** ID campaign nguồn nếu sao chép */
  source_campaign_id?: string

  /** Insights trả về từ API nếu có gọi kèm */
  insights?: FacebookResponse<FacebookInsight>

  /** Trạng thái thực tế (kế thừa từ base nhưng export để FE dễ import) */
  effective_status?: EffectiveStatus
}
