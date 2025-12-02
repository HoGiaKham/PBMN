import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueFacebookWebhook } from "../../queue/webhook.queue";

export class GhtkWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "ghtk", payload });
    await enqueueFacebookWebhook({ source: "ghtk", payload, webhookLogId });
  }
}


