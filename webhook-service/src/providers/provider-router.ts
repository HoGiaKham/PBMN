import { FastifyInstance } from "fastify";
import { facebookWebhookController } from "./facebook/facebook-webhook.controller";

export async function providerRouter(app: FastifyInstance) {
  await app.register(facebookWebhookController);
}


