import { FastifyInstance } from "fastify";
import { facebookWebhookController } from "./facebook/facebook-webhook.controller";
import { ghnWebhookController } from "./ghn/ghn-webhook.controller";
import { ghtkWebhookController } from "./ghtk/ghtk-webhook.controller";
import { viettelPostWebhookController } from "./viettel-post/viettel-post-webhook.controller";
import { spxWebhookController } from "./spx/spx-webhook.controller";
import { ladiPageWebhookController } from "./ladi-page/ladi-page-webhook.controller";

export async function providerRouter(app: FastifyInstance) {
  await app.register(facebookWebhookController);
  await app.register(ghnWebhookController);
  await app.register(ghtkWebhookController);
  await app.register(viettelPostWebhookController);
  await app.register(spxWebhookController);
  await app.register(ladiPageWebhookController);
}


