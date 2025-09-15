import { CacheableMemory } from "cacheable";
import { createKeyv } from "@keyv/redis";
import { Keyv } from "keyv";
import { ConfigService } from "@nestjs/config";

export const cacheStore = (configService: ConfigService) => {
  try {
    const redisUrl = configService.get<string>("REDIS_URL");
    const cacheTtl = configService.get<number>("CACHE_TTL");
    const lruSize = configService.get<number>("CACHE_LRU_SIZE");

    const stores = [
      new Keyv({
        store: new CacheableMemory({ ttl: cacheTtl, lruSize }),
      }),
      createKeyv(redisUrl),
    ];

    console.error("Create redis cache store");

    return { stores };
  } catch (err) {
    console.error("Failed to create cache store:", err);
    return {
      store: new Keyv({
        store: new CacheableMemory({ ttl: 10000 }),
      }),
    };
  }
};
