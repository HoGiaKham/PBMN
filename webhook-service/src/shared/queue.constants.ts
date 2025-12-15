export const PREFIX_QUEUE = "bull_queue";

export const QUEUES = {
  FACEBOOK_WEBHOOK: "facebook_webhook",
  SHIPPING_WEBHOOK: "shipping_webhook",
  LADI_PAGE_WEBHOOK: "ladi_page_webhook",
} as const;

export const JOBS = {
  WEBHOOK_EVENT: "webhook_events",
  SHIPPING_WEBHOOK_GHN: "shipping_webhook_ghn",
  SHIPPING_WEBHOOK_GHTK: "shipping_webhook_ghtk",
  SHIPPING_WEBHOOK_SPX: "shipping_webhook_spx",
  SHIPPING_WEBHOOK_VIETTEL_POST: "shipping_webhook_viettel_post",
  LADI_PAGE_WEBHOOK_EVENT: "ladi_page_webhook_event",
} as const;


