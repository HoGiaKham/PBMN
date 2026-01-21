export const WEBHOOK_QUEUE_CONNECTION = "webhook_queue";
export const MAIN_QUEUE_CONNECTION = "main_queue";
export const PREFIX_QUEUE = "bull_queue";

// Danh sách Queue
export const QUEUES = {
  REPORT: "report",
  FACEBOOK_SYNC: "facebook_sync",
  FACEBOOK: "facebook",
  FACEBOOK_WEBHOOK: "facebook_webhook",
  SHIPPING_WEBHOOK: "shipping_webhook",
  LADI_PAGE_WEBHOOK: "ladi_page_webhook",
  WORKFLOW: "workflow",
  TELESALE: "telesale",
  NOTIFICATION: "notification",
  ACCOUNTING: "accounting",
} as const;

// Jobs trong queue
export const JOBS = {
  REPORT_AUTOMATION: "report_automation", // Job chạy tự động
  SYNC_ACCOUNT: "account", // Job đồng bộ tài khoản Facebook
  SYNC_AD_ACCOUNT: "adaccount", // Job đồng bộ tài khoản quảng cáo
  SYNC_PAGE: "page", // Job đồng bộ tài khoản quảng cáo
  SYNC_CAMPAIGNS: "campaign", // Job đồng bộ chiến dịch trong tài khoản quảng cáo
  AD_BATCH_CREATOR: "ad_batch_creator", // Job tạo quảng cáo
  AD_CREATOR: "ad_creator", // Job tạo quảng cáo
  WORKFLOW_AUTOMATION: "workflow_automation", // Job chạy tự động
  WORKFLOW_AUTOMATION_SCHEDULER: "workflow_automation_scheduler", // Job chạy tự động
  WORKFLOW_TREE: "workflow_tree", // Job parent sau khi chạy tự động được kích hoạt
  WORKFLOW_FACEBOOK: "workflow_facebook", // Job xử lý case liên quan facebook (lấy dữ liệu, validate)
  WORKFLOW_VALIDATE: "workflow_validate", // Job xử lý case liên quan facebook (lấy dữ liệu, validate)
  WORKFLOW_ACTION: "workflow_action", // Job thực hiện action sau khi workflow_facebook thực hiện xong
  WORKFLOW_ACTION_PROCESSOR: "workflow_action_processor", // Job thực hiện action sau khi workflow_facebook thực hiện xong
  WEBHOOK_EVENT: "webhook_events", // Job thực hiện action sau khi workflow_facebook thực hiện xong
  SHIPPING_WEBHOOK_GHN: "shipping_webhook_ghn", // Job xử lý webhook từ GHN
  SHIPPING_WEBHOOK_GHTK: "shipping_webhook_ghtk", // Job xử lý webhook từ GHTK
  SHIPPING_WEBHOOK_SPX: "shipping_webhook_spx", // Job xử lý webhook từ SPX
  SHIPPING_WEBHOOK_VIETTEL_POST: "shipping_webhook_viettel_post", // Job xử lý webhook từ Viettel Post
  LADI_PAGE_WEBHOOK: "ladi_page_webhook", // Job xử lý webhook từ Ladi Page
  TELESALE_TASK: "telesale_task", // Job tạo task telesale từ số điện thoại
  TELESALE_SCHEDULED_ACTION: "telesale_scheduled_action", // Job chạy scheduled action sau khi task telesale được chuyển trạng thái
  TELESALE_TASK_UPDATE_BY_ORDER: "telesale_task_update_by_order", // Job update task telesale khi có order được tạo/cập nhật
  TELESALE_TASK_CONVERSION_ORDER: "telesale_task_conversion_order", // Job xử lý conversion order khi order được confirm
  NOTIFICATION_BY_PERMISSION: "notification_by_permission", // Job gửi thông báo đến users có permission cụ thể
  // Accounting jobs
  ACCOUNTING_VAT_INVOICE_LOG: "accounting_vat_invoice_log", // Job ghi log hóa đơn VAT
} as const;
// Jobs trong queue

export const WORKFLOW_ACTIONS = {
  CREATE_NEW_AD: "create_new_ad",
  PAUSE_AD: "pause_ad",
} as const;

export const FACEBOOK_ACTIONS = {
  FACEBOOK_MESSAGE: "facebook_message",
  FACEBOOK_COMMENT: "facebook_comment",
  FACEBOOK_DELIVERY: "facebook_delivery",
  FACEBOOK_REFERRAL: "facebook_referral",
} as const;

export const GHN_ACTIONS = {
  GHN_SWITCH_STATUS: "switch_status",
  GHN_UPDATE_FEE: "update_fee",
} as const;

export type JobName = (typeof JOBS)[keyof typeof JOBS];

export const FACEBOOK_QUEUE_EVENTS = "FACEBOOK_QUEUE_EVENTS";
