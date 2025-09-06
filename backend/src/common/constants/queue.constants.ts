export const PREFIX_QUEUE = "bull_queue";

// Danh sách Queue
export const QUEUE_FACEBOOK_SYNC = "facebook_sync";
export const QUEUE_WORKFLOW = "workflow";

// Jobs trong queue
export const JOBS = {
  SYNC_AD_ACCOUNT: "adaccount",
  SYNC_CAMPAIGNS: "campaign",
  WORKFLOW_AUTOMATION: "workflow_automation", // Job chạy tự động
  WORKFLOW_TREE: "workflow_tree", // Job parent sau khi chạy tự động được kích hoạt
  WORKFLOW_FACEBOOK: "workflow_facebook", // Job xử lý case liên quan facebook (lấy dữ liệu, validate)
  WORKFLOW_VALIDATE: "workflow_validate", // Job xử lý case liên quan facebook (lấy dữ liệu, validate)
  WORKFLOW_ACTION: "workflow_action", // Job thực hiện action sau khi workflow_facebook thực hiện xong
} as const;

export type JobName = (typeof JOBS)[keyof typeof JOBS];

export const FACEBOOK_QUEUE_EVENTS = "FACEBOOK_QUEUE_EVENTS";
