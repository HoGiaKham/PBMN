import { CacheModule } from '@nestjs/cache-manager';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CacheService } from './cache.service';
import { RedisClientProvider } from './redis.provider';
import { RedisModule } from '@nestjs-modules/ioredis';

@Global()
@Module({
	imports: [
		ConfigModule,
		CacheModule.register(),
		// CacheModule.registerAsync({
		// 	imports: [ConfigModule],
		// 	inject: [ConfigService],
		// 	useFactory: async (configService: ConfigService) => cacheStore(configService),
		// }),
		RedisModule.forRoot({
			type: 'single',
			url: 'redis://localhost:6379',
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
