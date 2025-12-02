import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueFacebookWebhook } from "../../queue/webhook.queue";

export class SpxWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "spx", payload });
    await enqueueFacebookWebhook({ source: "spx", payload, webhookLogId });
  }
}


