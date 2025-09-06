import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { CommonModule } from "./common/common.module";
import { DomainsModule } from "./domains/domains.module";
import { GlobalCacheModule } from "./infrastructure/cache/cache.module";
import { DatabaseModule } from "./infrastructure/database/database.module";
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
    DatabaseModule,
    GlobalCacheModule,
    MonitoringModule,
    QueueModule,
    CommonModule,
    DomainsModule,
    WebsocketModule,
    ExternalWebhooksModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
