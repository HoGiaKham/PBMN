import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueLadiPageWebhook } from "../../queue/webhook.queue";

export class LadiPageWebhookService {
  async handleWebhook(payload: any) {
    const webhookLogId = await saveWebhookLog({ source: "ladi-page", payload });
    await enqueueLadiPageWebhook({ 
      source: "ladi-page", 
      payload, 
      webhookLogId,
    });
  }
}

