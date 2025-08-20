import { Provider, Logger } from '@nestjs/common';
import Redis from 'ioredis';

export const RedisClientProvider: Provider = {
  provide: 'REDIS_CLIENT',
  useFactory: async () => {
    const logger = new Logger('RedisClient');

    const host = process.env.REDIS_HOST;
    const port = Number(process.env.REDIS_PORT);

    const client = new Redis({
      host: process.env.REDIS_HOST,
      port: Number(process.env.REDIS_PORT),
      retryStrategy: (times) => Math.min(times * 200, 3000),
    });

    client.on('connect', () =>
      logger.debug(`Redis connected to ${host}:${port}`),
    );
    client.on('error', (err) => logger.error(`Redis error: ${err.message}`));

    return client;
  },
};
