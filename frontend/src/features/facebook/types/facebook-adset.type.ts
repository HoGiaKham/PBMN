/**
 * TYPES ADSET (FE) — import từ shared
 */

import {
  AttributionSpec,
  BillingEvent,
  EffectiveStatus,
  FacebookMarketingBase,
  FacebookResponse,
  FacebookTargeting,
  FrequencyControlSpec,
  OptimizationGoal,
  PromotedObject,
} from '@/features/facebook/types'
import { FacebookInsight } from './facebook-insight'

/** Trạng thái adset do người dùng set */
export enum AdsetStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * Interface Adset (FE) mapping từ Facebook API
 * Kế thừa field chung từ FacebookEntityBase<AdsetStatus>
 * + bổ sung field đặc thù adset và insights.
 */
export interface FacebookAdset extends FacebookMarketingBase<AdsetStatus> {
  /** ID campaign chứa adset */
  campaign_id?: string

  /** Giá thầu tối đa (cent, string số) */
  bid_amount?: string | null

  /** Thời điểm kết thúc (ISO 8601) */
  end_time?: string | null

  /** Mục tiêu tối ưu hoá */
  optimization_goal?: OptimizationGoal

  /** Cách tính phí */
  billing_event?: BillingEvent

  /** Nhắm mục tiêu */
  targeting?: FacebookTargeting

  /** Đối tượng được tối ưu (pixel/page/app/...) */
  promoted_object?: PromotedObject

  /** Kiểu phân phối, attribution window, giới hạn tần suất, DC */
  pacing_type?: string[] | null
  attribution_spec?: AttributionSpec[] | null
  frequency_control_specs?: FrequencyControlSpec[] | null
  is_dynamic_creative?: boolean

  /** ID adset nguồn nếu clone */
  source_adset_id?: string | null

  /** Insights trả về từ API nếu có gọi kèm */
  insights?: FacebookResponse<FacebookInsight>

  /** Trạng thái thực tế (kế thừa từ base nhưng export để FE dễ import) */
  effective_status?: EffectiveStatus

  /** Cho phép mở rộng thêm field tuỳ phiên gọi API */
  [key: string]: unknown
}
