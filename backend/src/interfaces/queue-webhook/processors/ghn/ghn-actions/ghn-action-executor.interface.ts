import { IWebhookActionExecutor } from "src/interfaces/queue-webhook/interfaces/webhook-action-executor.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";

/**
 * GHN Action Executor Interface
 * Extends từ IWebhookActionExecutor chung
 */
export interface IGHNActionExecutor extends IWebhookActionExecutor {
  execute(payload: any): Promise<WebhookActionResult>;
}

