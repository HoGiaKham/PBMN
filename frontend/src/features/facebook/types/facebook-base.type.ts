/**
 * ===============================
 * SHARED ENUMS & TYPES CHO FE (Next.js)
 * ===============================
 * Dùng chung cho Campaign & Adset để tránh lặp code.
 * Nếu dùng monorepo, có thể chuyển file này sang @shared/types.
 */

/** Trạng thái thực tế (Facebook xác định) — dùng chung */
export enum EffectiveStatus {
  /** Đang hoạt động */
  ACTIVE = 'ACTIVE',
  /** Tạm dừng */
  PAUSED = 'PAUSED',
  /** Đã lưu trữ */
  ARCHIVED = 'ARCHIVED',
  /** Đã xoá */
  DELETED = 'DELETED',
  /** Đang xử lý (mới tạo, đang review...) */
  IN_PROCESS = 'IN_PROCESS',
  /** Có vấn đề (bị từ chối, thiếu ngân sách, policy...) */
  WITH_ISSUES = 'WITH_ISSUES',
}

/** Chiến lược đấu giá — dùng chung */
export enum BidStrategy {
  /** Thấp nhất có thể (không giới hạn giá thầu) */
  LOWEST_COST_WITHOUT_CAP = 'LOWEST_COST_WITHOUT_CAP',
  /** Thấp nhất nhưng đặt trần giá thầu */
  LOWEST_COST_WITH_BID_CAP = 'LOWEST_COST_WITH_BID_CAP',
  /** Giữ chi phí trung bình theo mục tiêu */
  COST_CAP = 'COST_CAP',
}

/**
 * Base cho mọi entity (Campaign/Adset) ở FE.
 * Dùng generic <StatusT> để mỗi entity truyền enum status riêng.
 */
export interface FacebookEntityBase<StatusT extends string = string> {
  /** ID Facebook cấp cho entity */
  id: string;

  /** ID tài khoản quảng cáo sở hữu entity */
  account_id?: string;

  /** Tên entity (campaign/adset) */
  name: string;

  /** Trạng thái do người dùng set (ACTIVE/PAUSED/...) */
  status?: StatusT;

  /** Trạng thái thực tế do FB tính toán */
  effective_status?: EffectiveStatus;

  /** Chiến lược đấu giá (nếu có) */
  bid_strategy?: BidStrategy | null;

  /** Ngân sách ngày (string cent, "1000" = $10.00) */
  daily_budget?: string | null;

  /** Ngân sách trọn đời (string cent) */
  lifetime_budget?: string | null;

  /** Ngân sách còn lại (read-only do FB trả về) */
  budget_remaining?: string | null;

  /** Thời điểm bắt đầu chạy (ISO 8601) */
  start_time?: string | null;

  /** Thời điểm tạo (ISO 8601) */
  created_time?: string;

  /** Thời điểm cập nhật gần nhất (ISO 8601) */
  updated_time?: string;

  /** Cho phép mở rộng tuỳ phiên API */
  [key: string]: unknown;
}

/**
 * ===============================
 * ENUMS/TYPES CHUNG CHO CAMPAIGN
 * ===============================
 */

/** Mục tiêu chiến dịch */
export enum CampaignObjective {
  OUTCOME_AWARENESS = 'OUTCOME_AWARENESS',
  OUTCOME_TRAFFIC = 'OUTCOME_TRAFFIC',
  OUTCOME_ENGAGEMENT = 'OUTCOME_ENGAGEMENT',
  OUTCOME_LEADS = 'OUTCOME_LEADS',
  OUTCOME_APP_PROMOTION = 'OUTCOME_APP_PROMOTION',
  OUTCOME_SALES = 'OUTCOME_SALES',
}

export const OUTCOME_LABELS = {
  OUTCOME_AWARENESS: "Mức độ nhận biết",
  OUTCOME_TRAFFIC: "Lưu lượng truy cập",
  OUTCOME_ENGAGEMENT: "Lượt tương tác",
  OUTCOME_LEADS: "Khách hàng tiềm năng",
  OUTCOME_APP_PROMOTION: "Quảng cáo ứng dụng",
  OUTCOME_SALES: "Doanh số",
} satisfies Record<CampaignObjective, string>;

export const OBJECTIVE_OPTIONS = (
  Object.entries(OUTCOME_LABELS) as [CampaignObjective, string][]
).map(([value, label]) => ({ value, label }));

/** Danh mục quảng cáo đặc biệt (hạn chế target) */
export enum SpecialAdCategory {
  NONE = 'NONE',
  CREDIT = 'CREDIT',
  EMPLOYMENT = 'EMPLOYMENT',
  HOUSING = 'HOUSING',
  POLITICAL = 'POLITICAL',
}

/** Kiểu mua quảng cáo / ngân sách */
export type BuyingType = 'AUCTION' | 'REACH_AND_FREQUENCY';

/**
 * ===============================
 * ENUMS/TYPES CHUNG CHO ADSET
 * ===============================
 */

/** Mục tiêu tối ưu hoá ở cấp adset */
export enum OptimizationGoal {
  NONE = 'NONE',
  IMPRESSIONS = 'IMPRESSIONS',
  REACH = 'REACH',
  LINK_CLICKS = 'LINK_CLICKS',
  LANDING_PAGE_VIEWS = 'LANDING_PAGE_VIEWS',
  LEAD_GENERATION = 'LEAD_GENERATION',
  MESSAGES = 'MESSAGES',
  OFFSITE_CONVERSIONS = 'OFFSITE_CONVERSIONS',
  CONVERSATIONS = 'CONVERSATIONS',
  APP_INSTALLS = 'APP_INSTALLS',
  VIDEO_VIEWS = 'VIDEO_VIEWS',
  THRUPLAY = 'THRUPLAY',
  POST_ENGAGEMENT = 'POST_ENGAGEMENT',
  PAGE_LIKES = 'PAGE_LIKES',
  EVENT_RESPONSES = 'EVENT_RESPONSES',
}

/** Cách tính phí */
export enum BillingEvent {
  IMPRESSIONS = 'IMPRESSIONS',
  LINK_CLICKS = 'LINK_CLICKS',
  APP_INSTALLS = 'APP_INSTALLS',
  PAGE_LIKES = 'PAGE_LIKES',
  POST_ENGAGEMENT = 'POST_ENGAGEMENT',
  VIDEO_VIEWS = 'VIDEO_VIEWS',
  THRUPLAY = 'THRUPLAY',
}

/** Targeting (rút gọn, đủ dùng cho FE) */
export interface FacebookTargeting {
  /** Tuổi tối thiểu */
  age_min?: number;
  /** Tuổi tối đa */
  age_max?: number;
  /** Giới tính (1=male, 2=female) */
  genders?: number[];

  /** Vị trí địa lý */
  geo_locations?: {
    /** Danh sách quốc gia (ISO code) */
    countries?: string[];
    /** Vùng/tiểu bang */
    regions?: { key: string }[];
    /** Thành phố + bán kính */
    cities?: { key: string; radius?: number; distance_unit?: 'mile' | 'kilometer' }[];
    /** Loại vị trí: ở nhà, mới ghé, đang du lịch */
    location_types?: ('home' | 'recent' | 'travel_in')[];
  };

  /** Locale (ngôn ngữ) */
  locales?: number[];

  /** Nền tảng hiển thị: facebook/instagram/audience_network/messenger */
  publisher_platforms?: string[];

  /** Vị trí hiển thị trong Facebook */
  facebook_positions?: string[];

  /** Vị trí hiển thị trong Instagram */
  instagram_positions?: string[];

  /** Thiết bị: mobile/desktop */
  device_platforms?: string[];

  /** Nhắm theo sở thích */
  interests?: { id: string; name: string }[];

  /** Nhắm theo hành vi */
  behaviors?: { id: string; name: string }[];

  /** Mở rộng khác nếu cần */
  [key: string]: unknown;
}

/** Đối tượng được tối ưu (conversion/messages/lead...) */
export interface FacebookPromotedObject {
  /** Pixel ID */
  pixel_id?: string;
  /** Page ID */
  page_id?: string;
  /** App ID */
  app_id?: string;
  /** Product set cho catalog sales */
  product_set_id?: string;
  /** Sự kiện custom (PURCHASE/LEAD/...) */
  custom_event_type?: string;
  /** Offline conversion dataset id */
  offline_conversion_data_set_id?: string;

  [key: string]: unknown;
}

/** Attribution window spec */
export interface AttributionSpec {
  /** Loại gán: click/view */
  event_type?: 'CLICK_THROUGH' | 'VIEW_THROUGH';
  /** Số ngày cửa sổ attribution */
  window_days?: number;
}

/** Frequency control spec */
export interface FrequencyControlSpec {
  /** Sự kiện tính tần suất (thường IMPRESSIONS) */
  event?: string;
  /** Khoảng ngày */
  interval_days?: number;
  /** Số lần tối đa trong khoảng */
  max_frequency?: number;
}
