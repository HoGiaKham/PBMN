import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueShippingWebhook } from "../../queue/webhook.queue";

export class GhnWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "ghn", payload });
    const type = payload?.Type || payload?.type || "unknown";
    await enqueueShippingWebhook({ 
      source: "ghn", 
      payload, 
      webhookLogId,
      type,
    });
  }
}


