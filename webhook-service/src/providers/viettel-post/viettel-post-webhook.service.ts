import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueFacebookWebhook } from "../../queue/webhook.queue";

export class ViettelPostWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "viettel-post", payload });
    await enqueueFacebookWebhook({ source: "viettel-post", payload, webhookLogId });
  }
}


