export const PREFIX_QUEUE = "bull_queue";

export const QUEUES = {
  FACEBOOK_WEBHOOK: "facebook_webhook",
  SHIPPING_WEBHOOK: "shipping_webhook",
} as const;

export const JOBS = {
  WEBHOOK_EVENT: "webhook_events",
  SHIPPING_WEBHOOK_EVENT: "shipping_webhook_events",
} as const;


