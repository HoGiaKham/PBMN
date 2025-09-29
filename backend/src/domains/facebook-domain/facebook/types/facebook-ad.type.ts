import {
  AdStatus,
  AttributionSpec,
  BillingEvent,
  FacebookAdCreative,
  FacebookAdset,
  FacebookCallToAction,
  FacebookCampaign,
  FacebookMarketingBase,
  FacebookTargeting,
  FrequencyControlSpec,
  OptimizationGoal,
  PromotedObject,
} from "src/domains/facebook-domain/facebook/types";

/**
 * FacebookAd
 *
 * Interface mô tả cấu trúc của một quảng cáo (Ad) trong Facebook Marketing API,
 * được rút gọn nhưng vẫn giữ đủ các field quan trọng để thao tác trong hệ thống.
 *
 * Kế thừa từ:
 * - FacebookMarketingBase<AdStatus>: các trường chung cho entity Marketing (id, name, status, ...)
 *
 * Bổ sung thêm:
 * - Thông tin liên kết đến adset / campaign
 * - Creative và Call To Action
 * - Các thiết lập nhắm mục tiêu, tối ưu, billing, tracking
 * - Một số metadata hỗ trợ clone / recommendations
 */
export interface FacebookAd extends FacebookMarketingBase<AdStatus> {
  /** ID của adset chứa quảng cáo này */
  adset_id?: string;

  /** ID của campaign chứa quảng cáo này */
  campaign_id?: string;

  /** Thông tin creative gắn với ad */
  creative?: FacebookAdCreative;

  /** Mục tiêu tối ưu hóa (override từ adset/campaign) */
  optimization_goal?: OptimizationGoal;

  /** Sự kiện billing (cách tính phí: IMPRESSIONS, CLICKS, APP_INSTALLS, …) */
  billing_event?: BillingEvent;

  /** Nhắm mục tiêu riêng (nếu override từ adset) */
  targeting?: FacebookTargeting;

  /** Promoted object (page, app, pixel, … được gắn vào ad) */
  promoted_object?: PromotedObject;

  /** Các option bổ sung về pacing (tốc độ phân phối ngân sách) */
  pacing_type?: string[] | null;

  /** Cấu hình attribution (cửa sổ quy đổi hành động) */
  attribution_spec?: AttributionSpec[] | null;

  /** Cấu hình giới hạn tần suất hiển thị */
  frequency_control_specs?: FrequencyControlSpec[] | null;

  /** Nếu ad này được clone từ ad khác thì lưu lại ID gốc */
  source_ad_id?: string | null;

  /** Tracking spec (pixel / app events / external events) */
  tracking_specs?: Record<string, unknown>[];

  /** Gợi ý tối ưu từ Facebook (nếu có) */
  recommendations?: Record<string, unknown>[];

  /** Campaign object đầy đủ của quảng cáo (nếu fetch kèm) */
  campaign?: FacebookCampaign;

  /** Adset object đầy đủ của quảng cáo (nếu fetch kèm) */
  adset?: FacebookAdset;

  /** Call To Action của quảng cáo (MESSAGE_PAGE, LEARN_MORE, SHOP_NOW, …) */
  callToAction?: FacebookCallToAction;
}
