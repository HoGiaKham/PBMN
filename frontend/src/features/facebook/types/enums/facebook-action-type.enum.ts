/**
 * Tập hợp tất cả action_type trong Facebook Ads Insights API.
 * Mỗi action_type thể hiện 1 loại hành động mà người dùng thực hiện.
 */
export enum FacebookActionTypeEnum {
  // =====================
  // 🔹 Engagement actions
  // =====================
  /** Người dùng nhấn like */
  LIKE = "like",
  /** Người dùng để lại comment */
  COMMENT = "comment",
  /** Người dùng thả cảm xúc (love, haha, wow...) trên bài viết/quảng cáo */
  POST_REACTION = "post_reaction",
  /** Tổng tương tác với bài viết/quảng cáo */
  POST_ENGAGEMENT = "post_engagement",
  /** Người dùng share bài viết/quảng cáo */
  POST_SHARE = "post_share",
  /** Người dùng lưu bài viết/quảng cáo */
  POST_SAVE = "post_save",
  /** Lượt tương tác với Trang */
  PAGE_ENGAGEMENT = "page_engagement",
  /** Người dùng like Trang */
  PAGE_LIKE = "page_like",
  /** Người dùng xem ảnh */
  PHOTO_VIEW = "photo_view",
  /** Người dùng tạo bài viết (post) */
  POST = "post",
  /** Tổng tương tác thô trên bài post (gross interactions) */
  POST_INTERACTION_GROSS = "post_interaction_gross",

  // =====================
  // 🔹 Click actions
  // =====================
  /** Người dùng click vào link bất kỳ */
  LINK_CLICK = "link_click",
  /** Click trực tiếp vào link trong quảng cáo */
  INLINE_LINK_CLICK = "inline_link_click",
  /** Click ra ngoài (outbound) */
  OUTBOUND_CLICK = "outbound_click",
  /** Click duy nhất (unique clicks) */
  UNIQUE_CLICK = "unique_click",
  /** Unique inline link click */
  UNIQUE_INLINE_LINK_CLICK = "unique_inline_link_click",
  /** Unique outbound click */
  UNIQUE_OUTBOUND_CLICK = "unique_outbound_click",

  // =====================
  // 🔹 Video actions
  // =====================
  /** Người dùng xem video */
  VIDEO_VIEW = "video_view",
  /** Video phát liên tục tối thiểu 2s */
  VIDEO_PLAY_2S_CONTINUOUS = "video_play_2s_continuous",
  /** Video phát tối thiểu 3s */
  VIDEO_PLAY_3S = "video_play_3s",
  /** Video phát tối thiểu 10s */
  VIDEO_PLAY_10S = "video_play_10s",
  /** Video phát tối thiểu 15s */
  VIDEO_PLAY_15S = "video_play_15s",
  /** Video phát tối thiểu 30s */
  VIDEO_PLAY_30S = "video_play_30s",
  /** Thời gian phát video trung bình */
  VIDEO_AVG_PLAY_TIME = "video_avg_play_time",
  /** ThruPlay (xem toàn bộ hoặc ≥15s) */
  THRUPLAY = "thruplay",

  // =====================
  // 🔹 Conversion actions
  // =====================
  /** Người dùng mua hàng */
  PURCHASE = "purchase",
  /** Thêm sản phẩm vào giỏ */
  ADD_TO_CART = "add_to_cart",
  /** Thêm thông tin thanh toán */
  ADD_PAYMENT_INFO = "add_payment_info",
  /** Người dùng bắt đầu checkout */
  INITIATE_CHECKOUT = "initiate_checkout",
  /** Hoàn tất đăng ký (offsite) */
  COMPLETE_REGISTRATION = "complete_registration",
  /** Người dùng trở thành lead */
  LEAD = "lead",
  /** Người dùng subscribe */
  SUBSCRIBE = "subscribe",
  /** Người dùng bắt đầu dùng thử */
  START_TRIAL = "start_trial",
  /** Người dùng submit form ứng tuyển/đăng ký */
  SUBMIT_APPLICATION = "submit_application",
  /** Người dùng xem nội dung (view content) */
  VIEW_CONTENT = "view_content",
  /** Người dùng tìm kiếm */
  SEARCH = "search",
  /** Người dùng liên hệ (contact) */
  CONTACT = "contact",
  /** Người dùng tùy chỉnh sản phẩm */
  CUSTOMIZE_PRODUCT = "customize_product",
  /** Người dùng quyên góp (donate) */
  DONATE = "donate",
  /** Người dùng tìm vị trí (find location) */
  FIND_LOCATION = "find_location",
  /** Người dùng đặt lịch (schedule) */
  SCHEDULE = "schedule",

  // =====================
  // 🔹 Messaging actions (onsite_conversion.*)
  // =====================
  /** Người dùng tạo đơn hàng qua tin nhắn */
  ONSITE_CONVERSION_MESSAGING_ORDER_CREATED_V2 = "onsite_conversion.messaging_order_created_v2",
  /** Cuộc trò chuyện mới bắt đầu (7 ngày) */
  ONSITE_CONVERSION_MESSAGING_CONVERSATION_STARTED_7D = "onsite_conversion.messaging_conversation_started_7d",
  /** Người dùng reply trong 7 ngày */
  ONSITE_CONVERSION_MESSAGING_CONVERSATION_REPLIED_7D = "onsite_conversion.messaging_conversation_replied_7d",
  /** Người dùng block tin nhắn */
  ONSITE_CONVERSION_MESSAGING_BLOCK = "onsite_conversion.messaging_block",
  /** Người dùng xem tin nhắn chào mừng */
  ONSITE_CONVERSION_MESSAGING_WELCOME_MESSAGE_VIEW = "onsite_conversion.messaging_welcome_message_view",
  /** Người dùng gửi tin nhắn depth 2 */
  ONSITE_CONVERSION_MESSAGING_USER_DEPTH_2_MESSAGE_SEND = "onsite_conversion.messaging_user_depth_2_message_send",
  /** Người dùng gửi tin nhắn depth 3 */
  ONSITE_CONVERSION_MESSAGING_USER_DEPTH_3_MESSAGE_SEND = "onsite_conversion.messaging_user_depth_3_message_send",
  /** Người dùng gửi tin nhắn depth 5 */
  ONSITE_CONVERSION_MESSAGING_USER_DEPTH_5_MESSAGE_SEND = "onsite_conversion.messaging_user_depth_5_message_send",
  /** Người dùng gửi tin nhắn trả lời đầu tiên */
  ONSITE_CONVERSION_MESSAGING_FIRST_REPLY = "onsite_conversion.messaging_first_reply",
  /** Tổng số kết nối tin nhắn */
  ONSITE_CONVERSION_TOTAL_MESSAGING_CONNECTION = "onsite_conversion.total_messaging_connection",

  // =====================
  // 🔹 Leads / Checkout (onsite/offsite/omni)
  // =====================
  /** Lead onsite */
  ONSITE_CONVERSION_LEAD = "onsite_conversion.lead",
  /** Lead onsite gộp */
  ONSITE_CONVERSION_LEAD_GROUPED = "onsite_conversion.lead_grouped",
  /** Lead trên web onsite */
  ONSITE_WEB_LEAD = "onsite_web_lead",
  /** Checkout onsite */
  ONSITE_CONVERSION_INITIATE_CHECKOUT = "onsite_conversion.initiate_checkout",
  /** Checkout trên web onsite */
  ONSITE_WEB_INITIATE_CHECKOUT = "onsite_web_initiate_checkout",
  /** Checkout omni-channel */
  OMNI_INITIATED_CHECKOUT = "omni_initiated_checkout",
  /** Complete registration offsite (Meta leads) */
  OFFSITE_COMPLETE_REGISTRATION_ADD_META_LEADS = "offsite_complete_registration_add_meta_leads",
  /** Search offsite (Meta leads) */
  OFFSITE_SEARCH_ADD_META_LEADS = "offsite_search_add_meta_leads",
  /** Content view offsite (Meta leads) */
  OFFSITE_CONTENT_VIEW_ADD_META_LEADS = "offsite_content_view_add_meta_leads",

  // =====================
  // 🔹 Purchase (onsite/offsite/omni)
  // =====================
  /** Purchase onsite */
  ONSITE_CONVERSION_PURCHASE = "onsite_conversion.purchase",
  /** Web purchase onsite */
  ONSITE_WEB_PURCHASE = "onsite_web_purchase",
  /** Web app purchase onsite */
  ONSITE_WEB_APP_PURCHASE = "onsite_web_app_purchase",
  /** App purchase onsite */
  ONSITE_APP_PURCHASE = "onsite_app_purchase",
  /** Purchase omni-channel */
  OMNI_PURCHASE = "omni_purchase",
}
