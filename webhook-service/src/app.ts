import Fastify from 'fastify';
import { env } from "./env";
import { webhookRoute } from "./routes/webhook.route";
import { healthRoute } from "./routes/health.route";

async function start() {
  const app = Fastify({ logger: true });

  // register webhook routes
  app.register(webhookRoute);
  app.register(healthRoute);

  app.listen({
    port: env.port,
    host: '0.0.0.0',
  });
}

start();
