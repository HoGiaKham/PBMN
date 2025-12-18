import { FastifyInstance } from "fastify";
import { LadiPageWebhookService } from "./ladi-page-webhook.service";

export async function ladiPageWebhookController(app: FastifyInstance) {
  const service = new LadiPageWebhookService();

  app.post("/webhook/ladi-page", async (request, reply) => {
    await service.handleWebhook(request.body);
    return reply.status(200).send("EVENT_RECEIVED");
  });
}

