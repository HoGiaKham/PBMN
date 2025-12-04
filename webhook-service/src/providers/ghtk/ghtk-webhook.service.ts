import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueShippingWebhook } from "../../queue/webhook.queue";

export class GhtkWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "ghtk", payload });
    const type = payload?.Type || payload?.type || "unknown";
    await enqueueShippingWebhook({ 
      source: "ghtk", 
      payload, 
      webhookLogId,
      type,
    });
  }
}


