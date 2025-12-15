import { IWebhookActionExecutor } from "src/interfaces/queue-webhook/interfaces/webhook-action-executor.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";

/**
 * Facebook Action Executor Interface
 * Extends từ IWebhookActionExecutor chung
 */
export interface IFacebookActionExecutor extends IWebhookActionExecutor {
  execute(payload: any): Promise<WebhookActionResult>;
}
