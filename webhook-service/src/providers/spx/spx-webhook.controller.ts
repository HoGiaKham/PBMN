import { FastifyInstance } from "fastify";
import { SpxWebhookService } from "./spx-webhook.service";

export async function spxWebhookController(app: FastifyInstance) {
  const service = new SpxWebhookService();

  app.post("/webhook/spx", async (request, reply) => {
    await service.handleWebhook(request.body);
    return reply.status(200).send("EVENT_RECEIVED");
  });
}


