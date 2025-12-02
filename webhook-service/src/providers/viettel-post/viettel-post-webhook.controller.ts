import { FastifyInstance } from "fastify";
import { ViettelPostWebhookService } from "./viettel-post-webhook.service";

export async function viettelPostWebhookController(app: FastifyInstance) {
  const service = new ViettelPostWebhookService();

  app.get("/webhook/viettel-post", async (request, reply) => {
    app.log.debug("Viettel Post webhook GET request received.");
    return reply.status(200).send("OK");
  });

  app.post("/webhook/viettel-post", async (request, reply) => {
    await service.handleWebhook(request.body);
    return reply.status(200).send("EVENT_RECEIVED");
  });
}


