/**
 * ===============================
 * CẤU HÌNH CHUNG CHO FACEBOOK API
 * ===============================
 */

/** Base URL của Facebook Graph API */
export const FACEBOOK_GRAPH_API_BASE = "https://graph.facebook.com";
export const FACEBOOK_GRAPH_VIDEO_API_BASE = "https://graph-video.facebook.com";

/** Phiên bản Facebook Graph API đang sử dụng */
export const FACEBOOK_GRAPH_API_VERSION = "v23.0";

/** Số lượng item mặc định khi gọi API (nếu không chỉ định limit) */
export const FACEBOOK_DEFAULT_LIMIT = 50;

/** URL gốc có kèm phiên bản API */
export const FACEBOOK_GRAPH_API_URL = `${FACEBOOK_GRAPH_API_BASE}/${FACEBOOK_GRAPH_API_VERSION}`;
export const FACEBOOK_GRAPH_VIDEO_API_URL = `${FACEBOOK_GRAPH_VIDEO_API_BASE}/${FACEBOOK_GRAPH_API_VERSION}`;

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
  "id", // ID cuộc hội thoại
  "snippet", // Nội dung tóm tắt tin nhắn mới nhất
  "updated_time", // Thời gian cập nhật cuối cùng
  "senders", // Danh sách người gửi
  "participants", // Danh sách người tham gia
  "message_count", // Số lượng tin nhắn
  "can_reply", // Có thể trả lời hay không
  "is_subscribed", // Có đang theo dõi hội thoại hay không
  "link", // Link tới hội thoại
  "unread_count", // Số tin chưa đọc
  "scoped_thread_key", // Khóa định danh thread trong app
].join(",");

/** Fields cho đối tượng message (Messenger) */
export const FACEBOOK_MESSAGE_FIELDS = [
  "id", // ID tin nhắn
  "message", // Nội dung tin nhắn (text)
  "from", // Người gửi
  "to", // Người nhận
  "attachments", // File đính kèm
  "sticker", // Sticker
  "created_time", // Thời gian tạo
  "tags", // Tag của tin nhắn (ví dụ: SENT, DELIVERED)
].join(",");

/** Fields cho đối tượng page (Fanpage) */
export const FACEBOOK_PAGES_FIELDS = [
  "id", // ID page
  "name", // Tên page
  "access_token", // Token page
  "category", // Danh mục page
  "is_owned", // Page có thuộc sở hữu của user không
  "tasks", // Quyền của account đối với page
  "business", // Thông tin doanh nghiệp sở hữu
].join(",");

/** Fields cho đối tượng ad account (Tài khoản quảng cáo) */
export const FACEBOOK_AD_ACCOUNTS_FIELDS = [
  "id", // ID tài khoản quảng cáo
  "name", // Tên tài khoản
  "account_status", // Trạng thái tài khoản
  "currency", // Loại tiền tệ
  "timezone_name", // Tên múi giờ
  "amount_spent", // Tổng số tiền đã chi
  "business", // Thông tin doanh nghiệp sở hữu
  "created_time", // Ngày tạo tài khoản
  "disable_reason", // Lý do bị vô hiệu hóa (nếu có)
  "owner", // Người sở hữu tài khoản
  "spend_cap", // Giới hạn chi tiêu
  "end_advertiser", // Advertiser cuối cùng (nếu tài khoản đại lý)
  "min_daily_budget", // Ngân sách tối thiểu/ngày (đơn vị micros)
  "user_tasks", // Quyền của account đối với tài khoản quảng cáo
].join(",");

/** Fields cho đối tượng campaign (Chiến dịch quảng cáo) */
export const FACEBOOK_CAMPAIGNS_FIELDS = [
  "id", // ID chiến dịch
  "name", // Tên chiến dịch
  "objective", // Mục tiêu chiến dịch
  "status", // Trạng thái do người dùng set
  "effective_status", // Trạng thái thực tế (Facebook tính)
  "created_time", // Ngày tạo
  "updated_time", // Ngày cập nhật
  "daily_budget", // Ngân sách ngày (cent)
  "lifetime_budget", // Ngân sách trọn đời (cent)
  "bid_strategy", // Chiến lược đấu giá
  "special_ad_categories", // Danh mục quảng cáo đặc biệt
].join(",");

/** Fields cho đối tượng campaign insights (mức campaign) */
export const FACEBOOK_CAMPAIGN_INSIGHTS_FIELDS = [
  "campaign_id",
  "date_start",
  "date_stop",
  "impressions",
  "reach",
  "clicks",
  "inline_link_clicks",
  "spend",
  "cpc",
  "cpm",
  "ctr",
  "actions", // mảng actions (offsite_conversion,...)
  "action_values", // giá trị theo actions (nếu có)
  "purchase_roas", // ROAS theo purchase
  // 'conversions',   // nếu bạn bật AEM/Conversions API có thể thêm
].join(",");

/** Fields cho đối tượng adset (Nhóm quảng cáo) */
export const FACEBOOK_ADSETS_FIELDS = [
  "id", // ID adset
  "name", // Tên adset
  "campaign_id", // Thuộc campaign nào
  "account_id", // Thuộc ad account nào
  "status", // Trạng thái do người dùng set
  "effective_status", // Trạng thái thực tế
  "created_time", // Ngày tạo
  "updated_time", // Ngày cập nhật
].join(",");

/** Fields cho đối tượng ad (Quảng cáo) */
export const FACEBOOK_ADS_FIELDS = [
  "id", // ID ad
  "name", // Tên quảng cáo
  "account_id", // Thuộc ad account nào
  "campaign_id", // Thuộc campaign nào
  "adset_id", // Thuộc adset nào
  "status", // Trạng thái do người dùng set
  "effective_status", // Trạng thái thực tế (Facebook tính toán)
  "created_time", // Ngày tạo quảng cáo
  "updated_time", // Ngày cập nhật quảng cáo)
].join(",");

export const FACEBOOK_VIDEOS_FIELDS = [
  "id",
  "title",
  "description",
  "created_time",
  "length",
  "status",
  "picture",
].join(",");

export const FACEBOOK_IMAGES_FIELDS = [
  "hash",
  "url",
  "url_128",
  "width",
  "height",
  "created_time",
].join(",");

export const FACEBOOK_PAGE_POSTS_FIELDS = [
  "id",
  "message",
  "created_time",
  "is_published",
  "status_type",
  "permalink_url",
  "full_picture",
  "attachments{media_type,media,url,unshimmed_url}",
].join(",");

export const FACEBOOK_ADCREATIVES_FIELDS = [
  "id",
  "name",
  "object_story_spec",
  "thumbnail_url",
  "asset_feed_spec",
  "effective_status",
  "status",
  "url_tags",
].join(",");

export const FACEBOOK_INSIGHTS_FIELDS = [
  "date_start",
  "date_stop",
  "impressions",
  "clicks",
  "spend",
  "cpm",
  "ctr",
  "cpc",
  "campaign_id",
  "campaign_name",
  "adset_id",
  "adset_name",
  "ad_id",
  "ad_name",
].join(",");

export const FACEBOOK_ADS_FIELDS_BASE = ["id", "name"].join(",");
export const FACEBOOK_ADS_FIELDS_ADSET =
  "adset{id,name,optimization_goal,bid_strategy,daily_budget,lifetime_budget,campaign_id,bid_amount,billing_event,targeting,promoted_object,destination_type}";

export const FACEBOOK_ADS_FIELDS_CAMPAIGN =
  "campaign{id,name,bid_strategy,daily_budget,lifetime_budget,budget_remaining,start_time,stop_time,created_time,updated_time,status,objective,buying_type,special_ad_categories,special_ad_category_country,spend_cap}";

export const FACEBOOK_ADS_FIELDS_CREATIVE =
  "creative{id,name,object_story_id,object_story_spec,thumbnail_url,status,url_tags}";

export const FACEBOOK_ADS_FIELDS_DETAILED = [
  FACEBOOK_ADS_FIELDS_BASE,
  FACEBOOK_ADS_FIELDS_ADSET,
  FACEBOOK_ADS_FIELDS_CAMPAIGN,
  FACEBOOK_ADS_FIELDS_CREATIVE,
].join(",");

/**
 * ===============================
 * WEBHOOK SUBSCRIPTION FIELDS
 * ===============================
 */

/** Default fields for webhook subscription */
export const FACEBOOK_WEBHOOK_DEFAULT_FIELDS = [
  "messages",
  "messaging_postbacks",
  "message_deliveries",
  "messaging_referrals",
  "message_reads",
  "messaging_handovers",
  "feed",
];

/** Default fields for Ad Account webhook subscription */
export const FACEBOOK_AD_ACCOUNT_WEBHOOK_DEFAULT_FIELDS = [
  "adaccount",
  "adcampaign",
  "adset",
  "ad",
  "ad_recommendations",
  "ads_async_creation_request",
  "creative_fatigue",
  "in_process_ad_objects",
  "product_set_issue",
  "with_issues_ad_objects",
];

/** All available webhook subscription fields */
export const FACEBOOK_WEBHOOK_ALL_FIELDS = [
  "messages",
  "messaging_postbacks",
  "message_deliveries",
  "message_reads",
  "messaging_handovers",
  "messaging_optins",
  "messaging_referrals",
  "messaging_policy_enforcement",
  "messaging_page_feedback",
  "messaging_handovers",
  "messaging_customer_information",
  "messaging_ice_breakers",
  "messaging_private_replies",
  "messaging_payments",
  "messaging_pre_checkouts",
  "messaging_checkout_updates",
  "messaging_account_linking",
  "messaging_game_plays",
  "messaging_app_roles",
  "messaging_reaction",
  "standby",
  "mention",
  "comment",
  "feed",
  "live_comments",
  "live_videos",
  "live_reactions",
  "video",
  "photos",
  "albums",
  "posts",
  "likes",
  "shares",
  "reactions",
  "reviews",
  "ratings",
  "business_payment",
  "business_verification",
  "business_dispute",
  "business_leadgen",
  "business_insights",
  "business_webhooks",
  "business_media",
  "business_events",
  "business_communication",
  "business_analytics",
  "business_catalogs",
  "business_orders",
  "business_products",
  "business_inventory",
  "business_pricing",
  "business_promotions",
  "business_ads",
  "business_campaigns",
  "business_ad_sets",
  "business_ad_creatives",
  "business_ad_insights",
  "business_custom_audiences",
  "business_pixel",
  "business_conversions",
  "business_events_manager",
  "business_app_events",
  "business_page_events",
  "business_instagram_events",
  "business_whatsapp_events",
  "business_messenger_events",
];

/** Endpoint for subscribing to page webhooks */
export const FACEBOOK_WEBHOOK_SUBSCRIBE_ENDPOINT = (pageId: string) =>
  `${FACEBOOK_GRAPH_API_URL}/${pageId}/subscribed_apps`;

/** Endpoint for unsubscribing from page webhooks */
export const FACEBOOK_WEBHOOK_UNSUBSCRIBE_ENDPOINT = (pageId: string) =>
  `${FACEBOOK_GRAPH_API_URL}/${pageId}/subscribed_apps`;

/** Endpoint for checking webhook subscription status */
export const FACEBOOK_WEBHOOK_STATUS_ENDPOINT = (pageId: string) =>
  `${FACEBOOK_GRAPH_API_URL}/${pageId}/subscribed_apps`;

/** Endpoint for checking webhook subscription status */
export const FACEBOOK_MESSAGE_ATTACHMENTS_ENDPOINT = (pageId: string) =>
  `${FACEBOOK_GRAPH_API_URL}/${pageId}/message_attachments`;
