import { saveWebhookLog } from "../../db/webhook-log.repo";
import { enqueueLadiPageWebhook } from "../../queue/webhook.queue";
import { env } from "../../env";

export class LadiPageWebhookService {
  async handleWebhook(payload: any) {
    // Call external API if URL is configured (non-blocking)
    if (env.ladiPage.webhookUrl) {
      try {
        await fetch(env.ladiPage.webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: typeof payload === "string" ? payload : JSON.stringify(payload),
        });
      } catch (error) {
        // Log error but don't block the flow
        console.error("Failed to call external ladi-page webhook API:", error);
      }
    }

    const webhookLogId = await saveWebhookLog({ source: "ladi-page", payload });

    await enqueueLadiPageWebhook({
      source: "ladi-page",
      payload,
      webhookLogId,
    });
  }
}

