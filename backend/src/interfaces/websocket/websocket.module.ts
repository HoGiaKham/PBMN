import { Module } from "@nestjs/common";
import { NotificationGateway } from "./gateways/notification.gateway";
import { GlobalCacheModule } from "src/infrastructure/cache/cache.module";

@Module({
  imports: [
    GlobalCacheModule,
  ],
  providers: [NotificationGateway],
  exports: [NotificationGateway],
})
export class WebsocketModule {}
