import { FastifyInstance } from "fastify";
import { GhtkWebhookService } from "./ghtk-webhook.service";

export async function ghtkWebhookController(app: FastifyInstance) {
  const service = new GhtkWebhookService();

  app.post("/webhook/ghtk", async (request, reply) => {
    await service.handleWebhook(request.body);
    return reply.status(200).send("EVENT_RECEIVED");
  });
}


