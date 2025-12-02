import { FastifyInstance } from "fastify";
import { SpxWebhookService } from "./spx-webhook.service";

export async function spxWebhookController(app: FastifyInstance) {
  const service = new SpxWebhookService();

  app.get("/webhook/spx", async (request, reply) => {
    app.log.debug("SPX webhook GET request received.");
    return reply.status(200).send("OK");
  });

  app.post("/webhook/spx", async (request, reply) => {
    await service.handleWebhook(request.body);
    return reply.status(200).send("EVENT_RECEIVED");
  });
}


