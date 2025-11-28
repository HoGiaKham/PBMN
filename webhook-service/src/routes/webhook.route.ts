import { FastifyInstance } from "fastify";
import { providerRouter } from "../providers/provider-router";

export async function webhookRoute(app: FastifyInstance) {
  await app.register(providerRouter);
}
