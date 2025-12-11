import { Logger, Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { REDIS_QUEUE_MAIN } from "src/shared/tokens/di.tokens";
import { baseRedisOptions } from "../redis.base-options";

export const RedisQueueMainProvider: Provider = {
  provide: REDIS_QUEUE_MAIN,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const logger = new Logger("RedisQueueMain");
    const client = new Redis({
      ...baseRedisOptions,
      host: config.get("REDIS_QUEUE_MAIN_HOST"),
      port: config.get<number>("REDIS_QUEUE_MAIN_PORT"),
      password: config.get("REDIS_QUEUE_MAIN_PASSWORD"),
    });

    client.on("ready", () => logger.debug("Redis Queue Main connected"));
    client.on("error", (err) => logger.error(err));

    return client;
  },
};
