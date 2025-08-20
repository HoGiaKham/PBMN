/**
 * TYPES AD (FE) — import từ shared
 */

import { FacebookResponse } from '@/features/facebook/types'
import {
  AttributionSpec,
  BillingEvent,
  EffectiveStatus,
  FacebookEntityBase,
  FacebookPromotedObject,
  FacebookTargeting,
  FrequencyControlSpec,
  OptimizationGoal,
} from '../../../facebook/types/facebook-base.type'
import { FacebookInsight } from '../../facebook-insights/types'

/** Trạng thái ad do người dùng set */
export enum AdStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * Interface Ad (FE) mapping từ Facebook API
 * Kế thừa field chung từ FacebookEntityBase<AdStatus>
 * + bổ sung field đặc thù ad và insights.
 */
export interface FacebookAd extends FacebookEntityBase<AdStatus> {
  /** ID adset chứa ad */
  adset_id?: string

  /** ID campaign chứa ad */
  campaign_id?: string

  /** Creative gắn với ad (nội dung quảng cáo) */
  creative?: {
    id: string
    name?: string
    object_story_spec?: Record<string, unknown> // text/image/video spec
  }

  /** Giá thầu tối đa (cent, string số) */
  bid_amount?: string | null

  /** Mục tiêu tối ưu hoá (thường kế thừa từ adset) */
  optimization_goal?: OptimizationGoal

  /** Cách tính phí */
  billing_event?: BillingEvent

  /** Nhắm mục tiêu (nếu override từ adset) */
  targeting?: FacebookTargeting

  /** Đối tượng được tối ưu (pixel/page/app/...) */
  promoted_object?: FacebookPromotedObject

  /** Các option bổ sung */
  pacing_type?: string[] | null
  attribution_spec?: AttributionSpec[] | null
  frequency_control_specs?: FrequencyControlSpec[] | null

  /** Nếu clone từ ad khác → ID ad nguồn */
  source_ad_id?: string | null

  /** Tracking spec (pixel/app events) */
  tracking_specs?: Record<string, unknown>[]

  /** Gợi ý tối ưu của Facebook (nếu có) */
  recommendations?: Record<string, unknown>[]

  /** Insights trả về từ API nếu có gọi kèm */
  insights?: FacebookResponse<FacebookInsight>

  /** Trạng thái thực tế (kế thừa từ base nhưng export để FE dễ import) */
  effective_status?: EffectiveStatus

  /** Cho phép mở rộng thêm field tuỳ phiên gọi API */
  [key: string]: unknown
}
