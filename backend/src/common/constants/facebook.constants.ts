/** 
 * ===============================
 * CẤU HÌNH CHUNG CHO FACEBOOK API
 * ===============================
 */

/** Base URL của Facebook Graph API */
export const FACEBOOK_GRAPH_API_BASE = 'https://graph.facebook.com';

/** Phiên bản Facebook Graph API đang sử dụng */
export const FACEBOOK_GRAPH_API_VERSION = 'v19.0';

/** Số lượng item mặc định khi gọi API (nếu không chỉ định limit) */
export const FACEBOOK_DEFAULT_LIMIT = 50;

/** URL gốc có kèm phiên bản API */
export const FACEBOOK_GRAPH_API_URL = `${FACEBOOK_GRAPH_API_BASE}/${FACEBOOK_GRAPH_API_VERSION}`;


/**
 * ===============================
 * ENDPOINT FACEBOOK (FUNCTION/CONST)
 * ===============================
 */

/**
 * Endpoint lấy danh sách tin nhắn trong 1 cuộc hội thoại
 * @param conversationId - ID cuộc hội thoại
 */
export const FACEBOOK_MESSAGES_ENDPOINT = (conversationId: string) =>
	`${FACEBOOK_GRAPH_API_URL}/${conversationId}/messages`;

/** Endpoint gửi tin nhắn từ page đã xác thực */
export const FACEBOOK_SEND_MESSAGE_ENDPOINT = `${FACEBOOK_GRAPH_API_URL}/me/messages`;

/** Endpoint lấy danh sách page mà user có quyền quản lý */
export const FACEBOOK_PAGES_ENDPOINT = `${FACEBOOK_GRAPH_API_URL}/me/accounts`;

/** Endpoint lấy danh sách tài khoản quảng cáo mà user có quyền */
export const FACEBOOK_AD_ACCOUNTS_ENDPOINT = `${FACEBOOK_GRAPH_API_URL}/me/adaccounts`;


/**
 * ===============================
 * DANH SÁCH FIELDS (FIELDS PARAM)
 * ===============================
 * Mỗi array là tập các field cần request khi gọi API Facebook, 
 * .join(',') để ghép thành chuỗi query param `fields=...`
 */

/** Fields cho đối tượng conversation (Messenger) */
export const FACEBOOK_CONVERSATION_FIELDS = [
	'id',                 // ID cuộc hội thoại
	'snippet',            // Nội dung tóm tắt tin nhắn mới nhất
	'updated_time',       // Thời gian cập nhật cuối cùng
	'senders',            // Danh sách người gửi
	'participants',       // Danh sách người tham gia
	'message_count',      // Số lượng tin nhắn
	'can_reply',          // Có thể trả lời hay không
	'is_subscribed',      // Có đang theo dõi hội thoại hay không
	'link',               // Link tới hội thoại
	'unread_count',       // Số tin chưa đọc
	'scoped_thread_key',  // Khóa định danh thread trong app
].join(',');


/** Fields cho đối tượng message (Messenger) */
export const FACEBOOK_MESSAGE_FIELDS = [
	'id',                 // ID tin nhắn
	'message',            // Nội dung tin nhắn (text)
	'from',               // Người gửi
	'to',                 // Người nhận
	'attachments',        // File đính kèm
	'created_time',       // Thời gian tạo
	'tags',               // Tag của tin nhắn (ví dụ: SENT, DELIVERED)
].join(',');


/** Fields cho đối tượng page (Fanpage) */
export const FACEBOOK_PAGES_FIELDS = [
	'id',                 // ID page
	'name',               // Tên page
	'access_token',       // Token page
	'category',           // Danh mục page
	'is_owned',           // Page có thuộc sở hữu của user không
	'picture',            // Ảnh đại diện page
].join(',');


/** Fields cho đối tượng ad account (Tài khoản quảng cáo) */
export const FACEBOOK_AD_ACCOUNTS_FIELDS = [
	'id',                 // ID tài khoản quảng cáo
	'name',               // Tên tài khoản
	'account_status',     // Trạng thái tài khoản
	'currency',           // Loại tiền tệ
	'timezone_name',      // Tên múi giờ
	'amount_spent',       // Tổng số tiền đã chi
	'business',           // Thông tin doanh nghiệp sở hữu
	'created_time',       // Ngày tạo tài khoản
	'disable_reason',     // Lý do bị vô hiệu hóa (nếu có)
	'owner',              // Người sở hữu tài khoản
	'spend_cap',          // Giới hạn chi tiêu
	'end_advertiser',     // Advertiser cuối cùng (nếu tài khoản đại lý)
	'min_daily_budget',   // Ngân sách tối thiểu/ngày (đơn vị micros)
].join(',');


/** Fields cho đối tượng campaign (Chiến dịch quảng cáo) */
export const FACEBOOK_CAMPAIGNS_FIELDS = [
	'id',                 // ID chiến dịch
	'name',               // Tên chiến dịch
	'objective',          // Mục tiêu chiến dịch
	'status',             // Trạng thái do người dùng set
	'effective_status',   // Trạng thái thực tế (Facebook tính)
	'created_time',       // Ngày tạo
	'updated_time',       // Ngày cập nhật
	'daily_budget',       // Ngân sách ngày (cent)
	'lifetime_budget',    // Ngân sách trọn đời (cent)
	'bid_strategy',       // Chiến lược đấu giá
	'special_ad_categories', // Danh mục quảng cáo đặc biệt
].join(',');


/** Fields cho đối tượng campaign insights (mức campaign) */
export const FACEBOOK_CAMPAIGN_INSIGHTS_FIELDS = [
	'campaign_id',
	'date_start',
	'date_stop',
	'impressions',
	'reach',
	'clicks',
	'inline_link_clicks',
	'spend',
	'cpc',
	'cpm',
	'ctr',
	'actions',          // mảng actions (offsite_conversion,...)
	'action_values',    // giá trị theo actions (nếu có)
	'purchase_roas',    // ROAS theo purchase
	// 'conversions',   // nếu bạn bật AEM/Conversions API có thể thêm
].join(',');


/** Fields cho đối tượng adset (Nhóm quảng cáo) */
export const FACEBOOK_ADSETS_FIELDS = [
  'id',                 // ID adset
  'name',               // Tên adset
  'campaign_id',        // Thuộc campaign nào
  'account_id',         // Thuộc ad account nào
  'status',             // Trạng thái do người dùng set
  'effective_status',   // Trạng thái thực tế
  'optimization_goal',  // Mục tiêu tối ưu hoá
  'billing_event',      // Cách tính phí
  'bid_strategy',       // Chiến lược đấu giá
  'bid_amount',         // Giá thầu (cent)
  'daily_budget',       // Ngân sách ngày (cent)
  'lifetime_budget',    // Ngân sách trọn đời (cent)
  'budget_remaining',   // Ngân sách còn lại (read-only)
  'start_time',         // Thời điểm bắt đầu
  'end_time',           // Thời điểm kết thúc
  'created_time',       // Ngày tạo
  'updated_time',       // Ngày cập nhật
  'targeting',          // Nhắm mục tiêu
  'promoted_object',    // Đối tượng tối ưu (pixel/page/app/event...)
  'pacing_type',        // Kiểu phân phối ngân sách
  'attribution_spec',   // Cửa sổ quy đổi
  'frequency_control_specs', // Ràng buộc tần suất
].join(',');