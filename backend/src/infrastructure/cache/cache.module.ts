// // cache.module.ts
// import { Global, Module } from '@nestjs/common';
// import { CacheModule } from '@nestjs/cache-manager';
// import { cacheStore } from './cache-providers';
 
// @Global()
// @Module({
//   imports: [
//     CacheModule.registerAsync({
//       useFactory: async () => cacheStore(),
//     }),
//   ],
//   exports: [CacheModule],
// })
// export class GlobalCacheModule {}
