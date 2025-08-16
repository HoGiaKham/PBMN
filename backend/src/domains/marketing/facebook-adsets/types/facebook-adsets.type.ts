import {
  AttributionSpec,
  BillingEvent,
  FacebookEntityBase,
  FacebookPromotedObject,
  FacebookTargeting,
  FrequencyControlSpec,
  OptimizationGoal
} from "../../types";

/**
 * Trạng thái Adset do người dùng thiết lập
 * - ACTIVE: Adset đang chạy
 * - PAUSED: Tạm dừng
 * - DELETED: Đã xoá
 * - ARCHIVED: Lưu trữ
 */
export enum AdsetStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * FacebookAdset — cấu trúc Adset rút gọn nhưng đủ dùng
 * Kế thừa từ FacebookEntityBase (các field chung), 
 * bổ sung các trường đặc thù riêng của Adset.
 */
export interface FacebookAdset extends FacebookEntityBase<AdsetStatus> {
  /** 
   * ID campaign chứa adset này 
   * (dùng để biết adset thuộc campaign nào) 
   */
  campaign_id?: string;

  /** 
   * Giá thầu tối đa (nếu có), đơn vị cent 
   * (string dạng số, ví dụ "200" = $2.00) 
   */
  bid_amount?: string | null;

  /** 
   * Ngày/giờ kết thúc chạy adset (ISO 8601) 
   * Nếu không set thì chạy vô thời hạn hoặc theo campaign 
   */
  end_time?: string | null;

  /** 
   * Mục tiêu tối ưu hoá của adset (OptimizationGoal)
   * Ví dụ: REACH, LINK_CLICKS, CONVERSIONS... 
   */
  optimization_goal?: OptimizationGoal;

  /** 
   * Cách tính phí (BillingEvent) 
   * Ví dụ: theo IMPRESSIONS, LINK_CLICKS, VIDEO_VIEWS... 
   */
  billing_event?: BillingEvent;

  /** 
   * Targeting — Nhắm mục tiêu đối tượng 
   * (độ tuổi, giới tính, vị trí, sở thích, hành vi...) 
   */
  targeting?: FacebookTargeting;

  /** 
   * Promoted Object — đối tượng được tối ưu 
   * Ví dụ: pixel_id, page_id, app_id... 
   */
  promoted_object?: FacebookPromotedObject;

  /** 
   * Tuỳ chọn bổ sung:
   * - pacing_type: Kiểu phân phối ngân sách (thường là "standard") 
   * - attribution_spec: Cửa sổ attribution (click/view) 
   * - frequency_control_specs: Ràng buộc tần suất hiển thị 
   * - is_dynamic_creative: Có bật Dynamic Creative hay không 
   */
  pacing_type?: string[] | null;
  attribution_spec?: AttributionSpec[] | null;
  frequency_control_specs?: FrequencyControlSpec[] | null;
  is_dynamic_creative?: boolean;

  /** 
   * Nếu adset này được clone từ adset khác 
   * → lưu ID adset nguồn 
   */
  source_adset_id?: string | null;
}
