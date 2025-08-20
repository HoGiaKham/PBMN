/**
 * ===============================
 * SHARED ENUMS & BASE INTERFACE
 * ===============================
 * Gom các phần trùng nhau để tái sử dụng cho cả Campaign và Adset
 */

/**
 * Trạng thái thực tế do Facebook xác định
 * - ACTIVE: Đang hoạt động
 * - PAUSED: Tạm dừng
 * - ARCHIVED: Đã lưu trữ
 * - DELETED: Đã xoá
 * - IN_PROCESS: Đang xử lý (ví dụ đang review)
 * - WITH_ISSUES: Có vấn đề (bị từ chối, thiếu ngân sách...)
 */
export enum EffectiveStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  ARCHIVED = 'ARCHIVED',
  DELETED = 'DELETED',
  IN_PROCESS = 'IN_PROCESS',
  WITH_ISSUES = 'WITH_ISSUES',
}

/**
 * Chiến lược đấu giá (dùng chung cho Campaign và Adset)
 * - LOWEST_COST_WITHOUT_CAP: Đấu giá thấp nhất, không giới hạn
 * - LOWEST_COST_WITH_BID_CAP: Đấu giá thấp nhất nhưng giới hạn giá thầu
 * - COST_CAP: Giữ giá trung bình ở mức mong muốn
 */
export enum BidStrategy {
  LOWEST_COST_WITHOUT_CAP = 'LOWEST_COST_WITHOUT_CAP',
  LOWEST_COST_WITH_BID_CAP = 'LOWEST_COST_WITH_BID_CAP',
  COST_CAP = 'COST_CAP',
}

/**
 * Interface cơ bản cho mọi entity (Campaign, Adset)
 * Dùng generic StatusT để mỗi entity có thể định nghĩa status riêng.
 */
export interface FacebookEntityBase<StatusT extends string = string> {
  /** ID Facebook cấp cho entity */
  id: string;

  /** ID tài khoản quảng cáo chứa entity */
  account_id?: string;

  /** Tên entity (chiến dịch hoặc adset) */
  name: string;

  /** Trạng thái do người dùng set (ACTIVE/PAUSED/...) */
  status?: StatusT;

  /** Trạng thái thực tế do Facebook tính toán */
  effective_status?: EffectiveStatus;

  /** Chiến lược đấu giá (nếu có) */
  bid_strategy?: BidStrategy | null;

  /** Ngân sách ngày (đơn vị: cent, dạng string) */
  daily_budget?: string | null;

  /** Ngân sách trọn đời (cent, string) */
  lifetime_budget?: string | null;

  /** Ngân sách còn lại (chỉ đọc, Facebook trả về) */
  budget_remaining?: string | null;

  /** Ngày bắt đầu chạy (ISO 8601) */
  start_time?: string | null;

  /** Ngày tạo entity */
  created_time?: string;

  /** Ngày cập nhật gần nhất */
  updated_time?: string;

  /** Cho phép mở rộng thêm field tuỳ phiên bản API */
  [key: string]: unknown;
}

/**
 * ===============================
 * ADSET ENUMS & INTERFACES
 * ===============================
 */

/**
 * Mục tiêu tối ưu hoá của Adset
 * Tuỳ thuộc Campaign Objective mà có các giá trị hợp lệ khác nhau
 */
export enum OptimizationGoal {
  NONE = 'NONE',
  IMPRESSIONS = 'IMPRESSIONS',
  REACH = 'REACH',
  LINK_CLICKS = 'LINK_CLICKS',
  LANDING_PAGE_VIEWS = 'LANDING_PAGE_VIEWS',
  LEAD_GENERATION = 'LEAD_GENERATION',
  MESSAGES = 'MESSAGES',
  OFFSITE_CONVERSIONS = 'OFFSITE_CONVERSIONS',
  CONVERSATIONS = 'CONVERSATIONS', // (dùng cho messages objective mới)
  APP_INSTALLS = 'APP_INSTALLS',
  VIDEO_VIEWS = 'VIDEO_VIEWS',
  THRUPLAY = 'THRUPLAY',
  POST_ENGAGEMENT = 'POST_ENGAGEMENT',
  PAGE_LIKES = 'PAGE_LIKES',
  EVENT_RESPONSES = 'EVENT_RESPONSES',
}

/**
 * Cách tính phí (Billing Event)
 * Facebook sẽ tính phí theo sự kiện được chọn
 */
export enum BillingEvent {
  IMPRESSIONS = 'IMPRESSIONS',
  LINK_CLICKS = 'LINK_CLICKS',
  APP_INSTALLS = 'APP_INSTALLS',
  PAGE_LIKES = 'PAGE_LIKES',
  POST_ENGAGEMENT = 'POST_ENGAGEMENT',
  VIDEO_VIEWS = 'VIDEO_VIEWS',
  THRUPLAY = 'THRUPLAY',
}

/**
 * Targeting — Nhắm mục tiêu quảng cáo
 * Bao gồm độ tuổi, giới tính, vị trí địa lý, sở thích, hành vi...
 */
export interface FacebookTargeting {
  /** Tuổi tối thiểu */
  age_min?: number;

  /** Tuổi tối đa */
  age_max?: number;

  /** Giới tính (1=male, 2=female) */
  genders?: number[];

  /** Thông tin vị trí địa lý */
  geo_locations?: {
    /** Quốc gia */
    countries?: string[];

    /** Vùng */
    regions?: { key: string }[];

    /** Thành phố (có thể kèm bán kính và đơn vị) */
    cities?: {
      key: string;
      radius?: number;
      distance_unit?: 'mile' | 'kilometer';
    }[];

    /** Loại vị trí: ở nhà, mới ghé gần đây, đang du lịch */
    location_types?: ('home' | 'recent' | 'travel_in')[];
  };

  /** Ngôn ngữ (locale ID) */
  locales?: number[];

  /** Nền tảng hiển thị (Facebook, IG, Audience Network, Messenger) */
  publisher_platforms?: string[];

  /** Vị trí hiển thị cụ thể trong Facebook */
  facebook_positions?: string[];

  /** Vị trí hiển thị trong Instagram */
  instagram_positions?: string[];

  /** Thiết bị (mobile/desktop) */
  device_platforms?: string[];

  /** Nhắm theo sở thích */
  interests?: { id: string; name: string }[];

  /** Nhắm theo hành vi */
  behaviors?: { id: string; name: string }[];

  /** Cho phép mở rộng thêm targeting khác */
  [key: string]: unknown;
}

/**
 * Promoted Object — đối tượng được tối ưu hoá
 * Thường dùng cho conversion/messages/lead
 */
export interface FacebookPromotedObject {
  /** Pixel theo dõi */
  pixel_id?: string;

  /** Trang Facebook liên kết */
  page_id?: string;

  /** App ID liên kết */
  app_id?: string;

  /** Product set cho catalog sales */
  product_set_id?: string;

  /** Sự kiện custom (PURCHASE, LEAD,...) */
  custom_event_type?: string;

  /** Offline conversion dataset */
  offline_conversion_data_set_id?: string;

  [key: string]: unknown;
}

/**
 * Attribution spec — quy định thời gian ghi nhận sự kiện
 * Ví dụ: click trong 7 ngày, view trong 1 ngày
 */
export interface AttributionSpec {
  /** Loại sự kiện: click/view */
  event_type?: 'CLICK_THROUGH' | 'VIEW_THROUGH';

  /** Số ngày cửa sổ attribution */
  window_days?: number;
}

/**
 * Frequency Control — ràng buộc tần suất hiển thị
 */
export interface FrequencyControlSpec {
  /** Sự kiện tính tần suất (thường là IMPRESSIONS) */
  event?: string;

  /** Khoảng ngày */
  interval_days?: number;

  /** Số lần tối đa trong khoảng */
  max_frequency?: number;
}

/**
 * ===============================
 * CAMPAIGN ENUMS
 * ===============================
 */

/**
 * Campaign Objective — mục tiêu chiến dịch
 */
export enum CampaignObjective {
  OUTCOME_AWARENESS = 'OUTCOME_AWARENESS',
  OUTCOME_TRAFFIC = 'OUTCOME_TRAFFIC',
  OUTCOME_ENGAGEMENT = 'OUTCOME_ENGAGEMENT',
  OUTCOME_LEADS = 'OUTCOME_LEADS',
  OUTCOME_APP_PROMOTION = 'OUTCOME_APP_PROMOTION',
  OUTCOME_SALES = 'OUTCOME_SALES',
}

/**
 * Special Ad Category — lĩnh vực đặc biệt bị hạn chế target
 * - CREDIT: tín dụng
 * - EMPLOYMENT: việc làm
 * - HOUSING: nhà ở
 * - POLITICAL: chính trị/xã hội
 */
export enum SpecialAdCategory {
  NONE = 'NONE',
  CREDIT = 'CREDIT',
  EMPLOYMENT = 'EMPLOYMENT',
  HOUSING = 'HOUSING',
  POLITICAL = 'POLITICAL',
}

/**
 * Buying Type — kiểu mua quảng cáo
 * - AUCTION: Đấu giá
 * - REACH_AND_FREQUENCY: Mua theo tần suất
 */
export type BuyingType = 'AUCTION' | 'REACH_AND_FREQUENCY';
