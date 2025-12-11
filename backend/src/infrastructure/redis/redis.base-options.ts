import { RedisOptions } from "ioredis";

export const baseRedisOptions: RedisOptions = {
  enableOfflineQueue: true,
  maxRetriesPerRequest: null,
  retryStrategy: (times) => Math.min(times * 200, 3000),
  lazyConnect: false,
};
