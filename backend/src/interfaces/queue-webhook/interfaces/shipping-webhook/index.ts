/**
 * Shipping Webhook Interfaces
 *
 * Tập trung tất cả các interfaces và types liên quan đến shipping webhook
 */

// Export payload interfaces
export { GHNWebhookPayload } from "./ghn-webhook.payload";
export { GHTKWebhookPayload } from "./ghtk-webhook.payload";
export { SPXWebhookPayload } from "./spx-webhook.payload";
export { ViettelPostWebhookPayload } from "./viettel-post-webhook.payload";

// Import payload types
import type { GHNWebhookPayload } from "./ghn-webhook.payload";
import type { GHTKWebhookPayload } from "./ghtk-webhook.payload";
import type { SPXWebhookPayload } from "./spx-webhook.payload";
import type { ViettelPostWebhookPayload } from "./viettel-post-webhook.payload";

/**
 * Shipping Webhook Job Data
 */
export interface ShippingWebhookJob<T = any> {
  provider: "ghn" | "ghtk" | "spx" | "viettel_post";
  payload: T;
  webhookLogId?: string;
}

/**
 * Typed shipping webhook jobs
 */
export type GHNWebhookJob = ShippingWebhookJob<GHNWebhookPayload>;
export type GHTKWebhookJob = ShippingWebhookJob<GHTKWebhookPayload>;
export type SPXWebhookJob = ShippingWebhookJob<SPXWebhookPayload>;
export type ViettelPostWebhookJob =
  ShippingWebhookJob<ViettelPostWebhookPayload>;
