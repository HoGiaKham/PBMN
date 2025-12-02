import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueFacebookWebhook } from "../../queue/webhook.queue";

export class GhnWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "ghn", payload });
    await enqueueFacebookWebhook({ source: "ghn", payload, webhookLogId });
  }
}


