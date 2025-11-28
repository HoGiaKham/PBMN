import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueFacebookWebhook } from "../../queue/webhook.queue";

export class FacebookWebhookService {
  async handleWebhook(payload: any) {
    await saveWebhookLog("facebook", payload);
    await enqueueFacebookWebhook({ source: "facebook", payload });
  }
}


