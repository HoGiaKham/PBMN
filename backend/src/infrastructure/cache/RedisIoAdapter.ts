import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { IoAdapter } from "@nestjs/platform-socket.io";
import { INestApplicationContext } from "@nestjs/common";
import { ServerOptions } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient, RedisClientOptions } from "redis";

export class RedisIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisIoAdapter.name);
  private adapterConstructor: ReturnType<typeof createAdapter>;
  private readonly configService: ConfigService;

  constructor(app: INestApplicationContext) {
    super(app);
    this.configService = app.get(ConfigService);
  }

  async connectToRedis(): Promise<void> {
    const url = this.configService.get<string>("REDIS_URL");
    const host = this.configService.get<string>("REDIS_HOST") ?? "127.0.0.1";
    const port = Number(this.configService.get<string>("REDIS_PORT") ?? "6379");
    const username = this.configService.get<string>("REDIS_USERNAME");
    const password = this.configService.get<string>("REDIS_PASSWORD");

    const baseOptions: RedisClientOptions = {};

    if (url) {
      baseOptions.url = url;
    } else {
      baseOptions.socket = {
        host,
        port,
      };
    }

    if (username) baseOptions.username = username;
    if (password) baseOptions.password = password;

    const pubClient = createClient(baseOptions);
    const subClient = pubClient.duplicate();

    pubClient.on("error", (err) =>
      this.logger.error(`Redis pubClient error: ${err?.message ?? err}`),
    );
    subClient.on("error", (err) =>
      this.logger.error(`Redis subClient error: ${err?.message ?? err}`),
    );

    await Promise.all([pubClient.connect(), subClient.connect()]);

    this.adapterConstructor = createAdapter(pubClient, subClient);
  }

  createIOServer(port: number, options?: ServerOptions): any {
    if (!this.adapterConstructor) {
      throw new Error(
        "Redis adapter is not connected. Did you forget to call connectToRedis()?",
      );
    }
    const server = super.createIOServer(port, options);
    server.adapter(this.adapterConstructor);
    return server;
  }
}
