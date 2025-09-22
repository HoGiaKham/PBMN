import {
  AdStatus,
  AttributionSpec,
  BillingEvent,
  FacebookAdCreative,
  FacebookAdset,
  FacebookCampaign,
  FacebookMarketingBase,
  FacebookTargeting,
  FrequencyControlSpec,
  OptimizationGoal,
  PromotedObject,
} from "src/domains/facebook-domain/facebook/types";

/**
 * FacebookAd — cấu trúc Ad rút gọn nhưng đủ dùng
 * Kế thừa từ FacebookMarketingBase (các field chung),
 * bổ sung các trường đặc thù riêng của Ad.
 */
export interface FacebookAd extends FacebookMarketingBase<AdStatus> {
  /** Adset chứa ad này */
  adset_id?: string;

  /** Campaign chứa ad này */
  campaign_id?: string;

  /** Creative ID gắn với ad */
  creative?: FacebookAdCreative;

  /** Mục tiêu tối ưu hoá (kế thừa từ adset/campaign) */
  optimization_goal?: OptimizationGoal;

  /** Cách tính phí */
  billing_event?: BillingEvent;

  /** Nhắm mục tiêu (nếu override từ adset) */
  targeting?: FacebookTargeting;

  /** Promoted object (page, app, pixel...) */
  promoted_object?: PromotedObject;

  /** Các option bổ sung */
  pacing_type?: string[] | null;
  attribution_spec?: AttributionSpec[] | null;
  frequency_control_specs?: FrequencyControlSpec[] | null;

  /** Nếu clone từ ad khác */
  source_ad_id?: string | null;

  /** Chiến dịch của quảng cáo */
  campaign?: FacebookCampaign;
  /** Nhóm quảng cáo của quảng cáo */
  adset?: FacebookAdset;
}
