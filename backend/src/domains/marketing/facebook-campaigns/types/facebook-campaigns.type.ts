import {
  BuyingType,
  CampaignObjective,
  FacebookEntityBase,
  SpecialAdCategory
} from "../../types";

/**
 * Trạng thái Campaign do người dùng thiết lập
 * - ACTIVE: Chiến dịch đang chạy
 * - PAUSED: Tạm dừng
 * - DELETED: Đã xoá
 * - ARCHIVED: Lưu trữ
 */
export enum CampaignStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * FacebookCampaign — cấu trúc Campaign rút gọn nhưng đủ dùng
 * Kế thừa từ FacebookEntityBase (các field chung),
 * bổ sung các trường đặc thù riêng của Campaign.
 */
export interface FacebookCampaign extends FacebookEntityBase<CampaignStatus> {
  /** 
   * Mục tiêu chiến dịch (Campaign Objective) 
   * Ví dụ: TRAFFIC, CONVERSIONS, LEAD_GENERATION...
   * Quyết định cách Facebook tối ưu quảng cáo. 
   */
  objective: CampaignObjective;

  /** 
   * Kiểu mua quảng cáo (BuyingType) 
   * - AUCTION: Đấu giá 
   * - REACH_AND_FREQUENCY: Mua theo tần suất định trước 
   */
  buying_type?: BuyingType;

  /** 
   * Special Ad Category — chiến dịch thuộc danh mục đặc biệt nào 
   * (CREDIT, EMPLOYMENT, HOUSING, POLITICAL...) 
   */
  special_ad_categories?: SpecialAdCategory[];

  /** 
   * Quốc gia áp dụng hạn chế Special Ad Category 
   * Ví dụ: ['US'] nếu campaign target Mỹ 
   */
  special_ad_category_country?: string[];

  /** 
   * Giới hạn chi tiêu (spend cap) của campaign 
   * (string đơn vị cent, null nếu không giới hạn) 
   */
  spend_cap?: string | null;

  /** 
   * Ngày/giờ kết thúc chạy chiến dịch (ISO 8601) 
   * Facebook dùng field này với tên `stop_time` 
   */
  stop_time?: string | null;

  /** 
   * Nếu campaign này được clone từ một campaign khác 
   * → lưu ID campaign nguồn 
   */
  source_campaign_id?: string | null;
}
