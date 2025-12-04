import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueShippingWebhook } from "../../queue/webhook.queue";

export class SpxWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "spx", payload });
    const type = payload?.Type || payload?.type || "unknown";
    await enqueueShippingWebhook({ 
      source: "spx", 
      payload, 
      webhookLogId,
      type,
    });
  }
}


