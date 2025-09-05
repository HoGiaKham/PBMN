export const PREFIX_QUEUE = "bull_queue";

// Danh sách Queue
export const QUEUE_FACEBOOK_SYNC = "facebook_sync";
export const QUEUE_WORKFLOW = "workflow";

// Jobs trong queue
export const JOBS = {
  SYNC_AD_ACCOUNT: "adaccount",
  SYNC_CAMPAIGNS: "campaign",
  WORKFLOW_AUTOMATION: "workflow_automation",
  WORKFLOW_TRIGGER: "workflow_trigger",
} as const;

export type JobName = (typeof JOBS)[keyof typeof JOBS];

export const FACEBOOK_QUEUE_EVENTS = "FACEBOOK_QUEUE_EVENTS";
