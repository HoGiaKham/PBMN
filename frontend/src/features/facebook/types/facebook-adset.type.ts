/**
 * TYPES ADSET (FE) - import từ shared
 */

import type {
  AttributionSpec,
  BillingEvent,
  DestinationType,
  EffectiveStatus,
  FacebookMarketingBase,
  FacebookResponse,
  FacebookTargeting,
  FrequencyControlSpec,
  OptimizationGoal,
  PromotedObject,
} from "@/features/facebook/types"
import type { FacebookInsight } from "./facebook-insight"

/** Trạng thái adset do người dùng set */
export enum AdsetStatus {
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  DELETED = "DELETED",
  ARCHIVED = "ARCHIVED",
}

/**
 * Interface Adset (FE) mapping từ Facebook API
 * Kế thừa field chung từ FacebookMarketingBase<AdsetStatus>
 * + bổ sung field đặc thù adset và insights.
 */
export interface FacebookAdset extends FacebookMarketingBase<AdsetStatus> {
  /** ID campaign chứa adset */
  campaign_id?: string

  /** Giá thầu tối đa (cent, string số; ví dụ "1000" = 10.00₫) */
  bid_amount?: string | null

  /** Thời điểm kết thúc của adset (ISO 8601, ví dụ: 2025-08-29T23:59:59Z) */
  end_time?: string | null

  /** Mục tiêu tối ưu hoá (clicks, impressions, conversions, …) */
  optimization_goal?: OptimizationGoal

  /** Cách tính phí (IMPRESSIONS, LINK_CLICKS, …) */
  billing_event?: BillingEvent

  /** Cấu hình nhắm mục tiêu (độ tuổi, giới tính, khu vực, sở thích, …) */
  targeting?: FacebookTargeting

  /** Đối tượng được tối ưu (pixel, page, app, catalog, …) */
  promoted_object?: PromotedObject

  /** Kiểu pacing phân phối ngân sách (STANDARD, ACCELERATED, …) */
  pacing_type?: string[] | null

  /** Attribution window config (1d_click, 7d_view, …) */
  attribution_spec?: AttributionSpec[] | null

  /** Quy định giới hạn tần suất hiển thị (ví dụ: tối đa 2 lần/7 ngày) */
  frequency_control_specs?: FrequencyControlSpec[] | null

  /** Có bật Dynamic Creative (tự động phối hợp asset) hay không */
  is_dynamic_creative?: boolean

  /** ID adset nguồn nếu adset này được clone/duplicate */
  source_adset_id?: string | null

  /** Kết quả thống kê (insights) trả về từ API nếu có gọi kèm */
  insights?: FacebookResponse<FacebookInsight>

  /** Trạng thái thực tế (Facebook đánh giá: ACTIVE, PAUSED, …) */
  effective_status?: EffectiveStatus

  /** Destination type (WEBSITE, APP, MESSENGER, …) */
  destination_type?: DestinationType
}
