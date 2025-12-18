import { FastifyInstance } from "fastify";
import { GhnWebhookService } from "./ghn-webhook.service";

export async function ghnWebhookController(app: FastifyInstance) {
  const service = new GhnWebhookService();

  app.post("/webhook/ghn", async (request, reply) => {
    await service.handleWebhook(request.body);
    return reply.status(200).send("EVENT_RECEIVED");
  });
}


