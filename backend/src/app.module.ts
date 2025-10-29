import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { CommonModule } from "./common/common.module";
import { DomainsModule } from "./domains/domains.module";
import { GlobalCacheModule } from "./infrastructure/cache/cache.module";
import { DatabaseModule } from "./infrastructure/database/database.module";
import { StorageModule } from "./infrastructure/minio/minio.module";
import { ExternalWebhooksModule } from "./interfaces/external-webhooks/external-webhooks.module";
import { MonitoringModule } from "./interfaces/monitoring/monitoring.module";
import { QueueModule } from "./interfaces/queue/queue.module";
import { WebsocketModule } from "./interfaces/websocket/websocket.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env"],
      ignoreEnvFile: process.env.IGNORE_ENV_FILE === "true",
    }),
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: () => ({
        storage: memoryStorage(),
      }),
    }),
    StorageModule,
    DatabaseModule,
    GlobalCacheModule,
    MonitoringModule,
    QueueModule,
    CommonModule,
    DomainsModule,
    WebsocketModule,
    ExternalWebhooksModule,
  ],
})
export class AppModule { }
