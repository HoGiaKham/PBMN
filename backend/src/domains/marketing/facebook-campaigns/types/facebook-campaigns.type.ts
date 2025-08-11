/**
 * ===============================
 * ENUM & TYPE MÔ TẢ FACEBOOK CAMPAIGN
 * ===============================
 * Các kiểu dữ liệu này dựa trên Facebook Marketing API
 * để mô tả trạng thái, mục tiêu, chiến lược đấu giá,
 * và cấu trúc cơ bản của một chiến dịch quảng cáo (Campaign).
 */

/**
 * Trạng thái chiến dịch do người dùng cấu hình trực tiếp
 * - ACTIVE: Chiến dịch đang bật
 * - PAUSED: Chiến dịch tạm dừng
 * - DELETED: Đã xóa (không còn hoạt động)
 * - ARCHIVED: Lưu trữ (ẩn khỏi giao diện nhưng vẫn tồn tại)
 */
export enum CampaignStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

/**
 * Trạng thái thực tế của chiến dịch do Facebook tính toán
 * Dựa trên nhiều yếu tố như lịch chạy, vi phạm chính sách, lỗi ngân sách...
 * - ACTIVE: Đang chạy
 * - PAUSED: Bị tạm dừng
 * - ARCHIVED: Đã lưu trữ
 * - DELETED: Đã xóa
 * - IN_PROCESS: Đang xử lý (ví dụ: mới tạo, đang review)
 * - WITH_ISSUES: Có vấn đề (ví dụ: bị từ chối, thiếu ngân sách)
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
 * Mục tiêu (Objective) của chiến dịch
 * Quyết định cách Facebook tối ưu quảng cáo và cách tính phí
 */
export enum CampaignObjective {
  BRAND_AWARENESS = 'BRAND_AWARENESS',         // Tăng nhận diện thương hiệu
  REACH = 'REACH',                             // Tiếp cận nhiều người nhất
  TRAFFIC = 'TRAFFIC',                         // Tăng lượng truy cập website/app
  ENGAGEMENT = 'ENGAGEMENT',                   // Tăng tương tác (like, comment, share)
  LEAD_GENERATION = 'LEAD_GENERATION',         // Thu thập thông tin khách hàng
  MESSAGES = 'MESSAGES',                       // Khuyến khích nhắn tin (Messenger/WhatsApp)
  CONVERSIONS = 'CONVERSIONS',                 // Tối ưu chuyển đổi (mua hàng, đăng ký)
  APP_INSTALLS = 'APP_INSTALLS',               // Tăng lượt cài đặt app
  VIDEO_VIEWS = 'VIDEO_VIEWS',                 // Tăng lượt xem video
  CATALOG_SALES = 'CATALOG_SALES',             // Bán hàng từ catalog sản phẩm
  STORE_TRAFFIC = 'STORE_TRAFFIC',             // Tăng lượt ghé thăm cửa hàng offline
}

/**
 * Chiến lược đấu giá (Bid Strategy)
 * - LOWEST_COST_WITHOUT_CAP: Tự động đấu giá thấp nhất có thể (không giới hạn giá thầu)
 * - LOWEST_COST_WITH_BID_CAP: Đấu giá thấp nhất nhưng giới hạn giá thầu tối đa
 * - COST_CAP: Giữ giá trung bình mỗi kết quả ở mức mong muốn
 */
export enum BidStrategy {
  LOWEST_COST_WITHOUT_CAP = 'LOWEST_COST_WITHOUT_CAP', // aka LOWEST_COST
  LOWEST_COST_WITH_BID_CAP = 'LOWEST_COST_WITH_BID_CAP', // aka BID_CAP
  COST_CAP = 'COST_CAP',
}

/**
 * Danh mục quảng cáo đặc biệt (Special Ad Category)
 * Một số lĩnh vực bị hạn chế nhắm mục tiêu để tuân thủ luật/quy định
 * - CREDIT: Tín dụng / cho vay
 * - EMPLOYMENT: Việc làm
 * - HOUSING: Nhà ở
 * - POLITICAL: Chính trị / xã hội
 * - NONE: Không thuộc danh mục đặc biệt
 */
export enum SpecialAdCategory {
  NONE = 'NONE',
  CREDIT = 'CREDIT',
  EMPLOYMENT = 'EMPLOYMENT',
  HOUSING = 'HOUSING',
  POLITICAL = 'POLITICAL', // aka SOCIAL_ISSUES_ELECTIONS_POLITICS
}

/**
 * Kiểu ngân sách / mua quảng cáo
 * - AUCTION: Đấu giá
 * - REACH_AND_FREQUENCY: Mua theo số lần hiển thị và tần suất cố định
 */
export type BuyingType = 'AUCTION' | 'REACH_AND_FREQUENCY';

/**
 * Cấu trúc dữ liệu FacebookCampaign (rút gọn nhưng đủ dùng)
 * Mapping trực tiếp từ Facebook Marketing API
 */
export interface FacebookCampaign {
  /** ID chiến dịch (do Facebook cấp) */
  id: string;

  /** ID tài khoản quảng cáo sở hữu chiến dịch (account_id) */
  account_id?: string;

  /** Tên chiến dịch */
  name: string;

  /** Mục tiêu chiến dịch */
  objective: CampaignObjective;

  /** Trạng thái do người dùng set */
  status?: CampaignStatus;

  /** Trạng thái thực tế do Facebook tính */
  effective_status?: EffectiveStatus;

  /** Kiểu ngân sách/mua quảng cáo */
  buying_type?: BuyingType;

  /** Danh mục quảng cáo đặc biệt (có thể rỗng) */
  special_ad_categories?: SpecialAdCategory[];

  /** Quốc gia áp dụng hạn chế danh mục quảng cáo đặc biệt */
  special_ad_category_country?: string[]; // Ví dụ: ['US']

  /** Chiến lược đấu giá */
  bid_strategy?: BidStrategy | null;

  /** Ngân sách hàng ngày (string số cent, ví dụ "1000" = $10.00) */
  daily_budget?: string | null;

  /** Ngân sách trọn đời (string số cent) */
  lifetime_budget?: string | null;

  /** Ngân sách còn lại (read-only) */
  budget_remaining?: string | null;

  /** Giới hạn chi tiêu (spend cap) */
  spend_cap?: string | null;

  /** Ngày bắt đầu chạy chiến dịch (ISO 8601) */
  start_time?: string | null;

  /** Ngày kết thúc chiến dịch (ISO 8601) */
  stop_time?: string | null;

  /** Thời điểm tạo chiến dịch (ISO 8601) */
  created_time?: string;

  /** Thời điểm cập nhật gần nhất (ISO 8601) */
  updated_time?: string;

  /** ID chiến dịch nguồn nếu được sao chép từ campaign khác */
  source_campaign_id?: string | null;
}