import { Global, Module } from "@nestjs/common";
import { CacheService } from "../cache/cache.service";
import { RedisCacheProvider } from "./providers/redis-cache.provider";
import { RedisQueueMainProvider } from "./providers/redis-queue-main.provider";
import { RedisWebhookProvider } from "./providers/redis-webhook.provider";

@Global()
@Module({
  providers: [
    RedisCacheProvider,
    RedisQueueMainProvider,
    RedisWebhookProvider,
    CacheService,
  ],
  exports: [
    RedisCacheProvider,
    RedisQueueMainProvider,
    RedisWebhookProvider,
    CacheService,
  ],
})
export class RedisModule {}
