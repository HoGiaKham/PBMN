import {
  INestApplicationContext,
  Logger
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient, RedisClientOptions } from 'redis';
import { ServerOptions } from 'socket.io';

// @Injectable()
// export class RedisIoAdapter extends IoAdapter {
//   private readonly logger = new Logger(RedisIoAdapter.name);
//   private adapterConstructor: ReturnType<typeof createAdapter>;

//   constructor(
//     @Inject(REDIS_PUBSUB) private readonly redisPubSub: Redis,
//   ) {
//     super();
//   }

//   async connectToRedis() {
//     // socket.io adapter cần 2 kết nối: pub + sub
//     const pubClient = this.redisPubSub;
//     const subClient = pubClient.duplicate({ lazyConnect: true });

//     await subClient.connect();

//     this.adapterConstructor = createAdapter(pubClient, subClient);

//     this.logger.log(
//       `Socket.IO Redis adapter connected (pub/sub on redis-pubsub)`
//     );
//   }

//   createIOServer(port: number, options?: ServerOptions): any {
//     if (!this.adapterConstructor) {
//       throw new Error('Redis adapter not connected!');
//     }
//     const server = super.createIOServer(port, options);
//     server.adapter(this.adapterConstructor);
//     return server;
//   }
// }

export class RedisIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisIoAdapter.name);
  private adapterConstructor: ReturnType<typeof createAdapter>;
  private readonly configService: ConfigService;

  constructor(app: INestApplicationContext) {
    super(app);
    this.configService = app.get(ConfigService);
  }

  async connectToRedis(): Promise<void> {
    const host = this.configService.get<string>("REDIS_PUBSUB_HOST");
    const port = Number(this.configService.get<string>("REDIS_PUBSUB_PORT"));
    const password = this.configService.get<string>("REDIS_PUBSUB_PASSWORD");

    const baseOptions: RedisClientOptions = {
      socket: { host, port },
      password,
    };

    const pubClient = createClient(baseOptions);
    const subClient = createClient(baseOptions);

    pubClient.on("connect", () =>
      this.logger.debug(`pubClient connected redis-pubsub at ${host}:${port}`),
    );
    subClient.on("connect", () =>
      this.logger.debug(`subClient connected redis-pubsub at ${host}:${port}`),
    );

    pubClient.on("error", (err) =>
      this.logger.error(`Redis pubClient error: ${err?.message ?? err}`),
    );
    subClient.on("error", (err) =>
      this.logger.error(`Redis subClient error: ${err?.message ?? err}`),
    );

    await Promise.all([pubClient.connect(), subClient.connect()]);

    this.adapterConstructor = createAdapter(pubClient, subClient);

    this.logger.debug("Socket.IO Redis adapter initialized using redis-pubsub");
  }

  createIOServer(port: number, options?: ServerOptions): any {
    if (!this.adapterConstructor) {
      throw new Error(
        "Redis adapter is not connected. Did you forget to call connectToRedis()?"
      );
    }

    const server = super.createIOServer(port, {
      ...options,
      cors: true,
      transports: ["websocket", "polling"],
    });

    server.adapter(this.adapterConstructor);

    this.logger.debug(`Socket.IO server created on port ${port}`);

    return server;
  }
}