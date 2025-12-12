import Fastify from 'fastify';
import { env } from "./env";
import { webhookRoute } from "./routes/webhook.route";
import { healthRoute } from "./routes/health.route";

async function start() {
  const app = Fastify({ logger: true });

  // Add custom content type parser for JSON that handles empty/invalid bodies gracefully
  // app.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
  //   try {
  //     const json = body === '' || body === null || body === undefined ? {} : JSON.parse(body as string); 
  //     done(null, json);
  //   } catch (err) {
  //     // If JSON parsing fails, return empty object instead of throwing error
  //     app.log.warn({ body, error: err }, "Failed to parse JSON body, using empty object");
  //     done(null, {});
  //   }
  // });

  // Error handler for JSON parsing errors
  // app.setErrorHandler((error: any, request, reply) => {
  //   if (error?.code === 'FST_ERR_CTP_INVALID_JSON_BODY') {
  //     app.log.warn({ url: request.url }, "Invalid JSON body received, treating as empty");
  //     return reply.status(200).send("EVENT_RECEIVED");
  //   }
  //   app.log.error({ error }, "Unhandled error");
  //   return reply.status(500).send({ error: "Internal server error" });
  // });

  // register webhook routes
  app.register(webhookRoute);
  app.register(healthRoute);

  app.listen({
    port: env.port,
    host: '0.0.0.0',
  });
}

start();
