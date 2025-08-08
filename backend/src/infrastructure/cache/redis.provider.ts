import { Provider } from '@nestjs/common';
import Redis from 'ioredis';

export const RedisClientProvider: Provider = {
	provide: 'REDIS_CLIENT',
	useFactory: async () => {
		const client = new Redis({
			host: 'localhost',
			port: 6379,
		});

		client.on('connect', () => {
			console.log('✅ Redis connected');
		});

		client.on('error', (err) => {
			console.error('❌ Redis error:', err);
		});

		return client;
	},
};
