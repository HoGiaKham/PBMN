import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Notification } from "./domain/entities/notification.entity";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { NotificationController } from "./interface/controllers/notifications.controller";
import { GetNotificationsUseCase } from "./application/use-cases/get-notifications.usecase";
import { MarkReadUseCase } from "./application/use-cases/mark-read.usecase";
import { RemoveNotificationUseCase } from "./application/use-cases/remove-notification.usecase";
import { NotifyUserUseCase } from "./application/use-cases/notify-user.usecase";
import { NotifyAllUseCase } from "./application/use-cases/notify-all.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([Notification]), WebsocketModule],
  controllers: [NotificationController],
  providers: [
    GetNotificationsUseCase,
    MarkReadUseCase,
    RemoveNotificationUseCase,
    NotifyUserUseCase,
    NotifyAllUseCase,
  ],
  exports: [NotifyUserUseCase, NotifyAllUseCase],
})
export class NotificationsModule {}
