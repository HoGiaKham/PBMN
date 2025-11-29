import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { CommonModule } from "./common/common.module";
import { DomainsModule } from "./domains/domains.module";
// import { GlobalCacheModule } from "./infrastructure/cache/cache.module";
import { DatabaseModule } from "./infrastructure/database/database.module";
import { StorageModule } from "./infrastructure/minio/minio.module";
import { ExternalWebhooksModule } from "./interfaces/external-webhooks/external-webhooks.module";
import { MonitoringModule } from "./interfaces/monitoring/monitoring.module";
import { QueueModule } from "./interfaces/queue/queue.module";
import { WebhookQueueModule } from "./interfaces/queue-webhook/webhook-queue.module";
import { WebsocketModule } from "./interfaces/websocket/websocket.module";
import { ShippingModule } from "./application/shipping/shipping.module";
import { GHTKModule } from "./integration/shipping/ghtk/ghtk.module";
import { GHNModule } from "./integration/shipping/ghn/ghn.module";
import { ViettelPostModule } from "./integration/shipping/viettel-post/viettel-post.module";
import { isTrue } from "./common/helper/handle-value-type.helper";
import { RedisModule } from "./infrastructure/redis/redis.module";
 
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env"],
      ignoreEnvFile: isTrue(process.env.IGNORE_ENV_FILE),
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
    // GlobalCacheModule,
    RedisModule,
    MonitoringModule,
    QueueModule,
    WebhookQueueModule,
    ShippingModule, // Phải import trước các shipping provider modules
    GHTKModule, // Shipping provider module - sẽ tự đăng ký vào factory
    GHNModule, // Shipping provider module - sẽ tự đăng ký vào factory
    ViettelPostModule, // Shipping provider module - sẽ tự đăng ký vào factory
    CommonModule,
    DomainsModule,
    WebsocketModule,
    ExternalWebhooksModule,
  ],
})
export class AppModule {}
