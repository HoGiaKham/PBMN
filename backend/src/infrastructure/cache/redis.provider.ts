import { Logger, Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis, { RedisOptions } from "ioredis";
import { REDIS_CLIENT } from "src/shared/value-objects/redis.token";

export const RedisClientProvider: Provider = {
  provide: REDIS_CLIENT,
  inject: [ConfigService],
  useFactory: async (configService: ConfigService) => {
    const logger = new Logger("RedisClient");

    const url = configService.get<string>("REDIS_URL");
    const host = configService.get<string>("REDIS_HOST") ?? "127.0.0.1";
    const port = Number(configService.get<string>("REDIS_PORT") ?? "6379");
    const username = configService.get<string>("REDIS_USERNAME");
    const password = configService.get<string>("REDIS_PASSWORD");
    const tls = configService.get<string>("REDIS_TLS");

    const baseOptions: RedisOptions = {
      enableOfflineQueue: true,
      retryStrategy: (times) => Math.min(times * 200, 3000),
      maxRetriesPerRequest: null,
      lazyConnect: false,
    };

    if (username) baseOptions.username = username;
    if (password) baseOptions.password = password;

    if (tls && tls !== "false" && tls !== "0") {
      baseOptions.tls = {};
    }

    const client = url
      ? new Redis(url, baseOptions)
      : new Redis({
          ...baseOptions,
          host,
          port,
        });

    client.on("error", (err) =>
      logger.error(`Redis error: ${err?.message ?? err}`),
    );
    client.on("connect", () =>
      logger.debug(
        `Redis connecting to ${client.options.host ?? host}:${
          client.options.port ?? port
        }`,
      ),
    );
    client.on("ready", () =>
      logger.log(
        `Redis ready at ${client.options.host ?? host}:${
          client.options.port ?? port
        }`,
      ),
    );

    try {
      await client.ping();
    } catch (err) {
      logger.error(`Redis ping failed: ${String(err)}`);
      throw err;
    }

    return client;
  },
};
