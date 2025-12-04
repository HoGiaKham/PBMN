import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueShippingWebhook } from "../../queue/webhook.queue";

export class ViettelPostWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "viettel-post", payload });
    const type = payload?.Type || payload?.type || "unknown";
    await enqueueShippingWebhook({ 
      source: "viettel-post", 
      payload, 
      webhookLogId,
      type,
    });
  }
}


