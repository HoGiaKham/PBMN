import { FastifyInstance } from "fastify";
import { env } from "../../env";
import { FacebookWebhookService } from "./facebook-webhook.service";

interface FacebookVerifyQuery {
  "hub.mode"?: string;
  "hub.verify_token"?: string;
  "hub.challenge"?: string;
}

export async function facebookWebhookController(app: FastifyInstance) {
  const service = new FacebookWebhookService();

  app.get("/webhook/facebook", async (request, reply) => {
    const query = request.query as FacebookVerifyQuery;
    const mode = query["hub.mode"];
    const token = query["hub.verify_token"];
    const challenge = query["hub.challenge"];

    if (mode === "subscribe" && token === env.facebook.verifyToken) {
      app.log.debug("Webhook verified successfully.");
      return reply.status(200).send(challenge);
    }

    app.log.warn("Webhook verification failed.");
    return reply.status(403).send();
  });

  app.post("/webhook/facebook", async (request, reply) => {
    await service.handleWebhook(request.body);
    return reply.status(200).send("EVENT_RECEIVED");
  });
}


