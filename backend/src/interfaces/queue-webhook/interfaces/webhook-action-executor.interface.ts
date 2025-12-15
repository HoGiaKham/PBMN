import { WebhookActionResult } from "./webhook-action-result.type";

/**
 * Interface chung cho tất cả Webhook Action Executors
 * Sử dụng cho Facebook, GHN, và các webhook providers khác
 */
export interface IWebhookActionExecutor {
  readonly type: string;
  execute(payload: any): Promise<WebhookActionResult>;
}

