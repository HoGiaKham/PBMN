import { CacheModule } from "@nestjs/cache-manager";
import { Global, Module } from "@nestjs/common";
import { CacheService } from "./cache.service";
import { RedisClientProvider } from "./redis.provider";

@Global()
@Module({
  imports: [CacheModule.register()],
  exports: [CacheModule, CacheService, RedisClientProvider],
  providers: [CacheService, RedisClientProvider],
})
export class GlobalCacheModule {}
