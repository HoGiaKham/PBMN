import { Global, Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { cacheStore } from './cache-providers';

@Global()
@Module({
	imports: [
		ConfigModule,
		CacheModule.registerAsync({
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: async (configService: ConfigService) => cacheStore(configService),
		}),
	],
	exports: [CacheModule],
})
export class GlobalCacheModule { }
