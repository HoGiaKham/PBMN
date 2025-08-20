import {
  FacebookEntityBase,
  OptimizationGoal,
  BillingEvent,
  FacebookTargeting,
  FacebookPromotedObject,
  AttributionSpec,
  FrequencyControlSpec,
} from '../../types';

/**
 * Trạng thái Ad do người dùng thiết lập
 * - ACTIVE: Quảng cáo đang chạy
 * - PAUSED: Tạm dừng
 * - DELETED: Đã xoá
 * - ARCHIVED: Lưu trữ
 */
export enum AdStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * FacebookAd — cấu trúc Ad rút gọn nhưng đủ dùng
 * Kế thừa từ FacebookEntityBase (các field chung),
 * bổ sung các trường đặc thù riêng của Ad.
 */
export interface FacebookAd extends FacebookEntityBase<AdStatus> {
  /** Adset chứa ad này */
  adset_id?: string;

  /** Campaign chứa ad này */
  campaign_id?: string;

  /** Creative ID gắn với ad */
  creative?: {
    id: string;
    name?: string;
  };

  /** Mục tiêu tối ưu hoá (kế thừa từ adset/campaign) */
  optimization_goal?: OptimizationGoal;

  /** Cách tính phí */
  billing_event?: BillingEvent;

  /** Nhắm mục tiêu (nếu override từ adset) */
  targeting?: FacebookTargeting;

  /** Promoted object (page, app, pixel...) */
  promoted_object?: FacebookPromotedObject;

  /** Các option bổ sung */
  pacing_type?: string[] | null;
  attribution_spec?: AttributionSpec[] | null;
  frequency_control_specs?: FrequencyControlSpec[] | null;

  /** Nếu clone từ ad khác */
  source_ad_id?: string | null;
}
