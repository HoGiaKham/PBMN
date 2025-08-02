// import { createKeyv } from '@keyv/redis';
// import { CacheableMemory } from 'cacheable';
// import { Keyv } from 'keyv';
// import Redis from 'ioredis';
// import { WinstonLogger } from '../logger/winston-logger.service';

// export const cacheStore = () => {
//   const logger = new WinstonLogger();
//   try {
//     // const redisStore = new KeyvRedis('redis://localhost:6379');
//     // redisStore.redis.on('error', (err) => {
//     // 	logger.error('🚨 Redis error: ' + err.message, err.stack, 'RedisClient');
//     // 	// Tùy chọn: gửi Telegram, Prometheus, v.v.
//     // });
//     const redisClient = new Redis('redis://localhost:6379');

//     redisClient.on('error', (err) => {
//       logger.error('Failed to create cache store', err.message);
//     });

//     const stores = [
//       new Keyv({
//         store: new CacheableMemory({ ttl: 10000, lruSize: 5000 }),
//       }),
//       createKeyv('redis://localhost:6379'),
//     ];

//     return { stores };
//   } catch (err) {
//     logger.error('Failed to create cache store', err);
//     return {
//       store: new Keyv({
//         store: new CacheableMemory({ ttl: 10000 }),
//       }),
//     };
//   }
// };
