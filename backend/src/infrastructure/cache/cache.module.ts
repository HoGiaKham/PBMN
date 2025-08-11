import { RedisModule } from '@nestjs-modules/ioredis';
import { CacheModule } from '@nestjs/cache-manager';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CacheService } from './cache.service';
import { RedisClientProvider } from './redis.provider';

@Global()
@Module({
	imports: [
		ConfigModule.forRoot({ isGlobal: true }),
		CacheModule.register(),
		RedisModule.forRoot({
			type: 'single',
			url: process.env.REDIS_URL
		}),
	],
	exports: [
		CacheModule,
		CacheService,
		RedisClientProvider
	],
	providers: [
		CacheService,
		RedisClientProvider
	]
})
export class GlobalCacheModule { }
