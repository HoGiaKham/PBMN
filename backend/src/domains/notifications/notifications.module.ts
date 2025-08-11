import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationService } from './notifications.service';
import { WebsocketModule } from 'src/interfaces/websocket/websocket.module';
import { NotificationController } from './notifications.controller';

@Module({
	imports: [
		TypeOrmModule.forFeature([Notification]),
		WebsocketModule,
	],
	controllers: [NotificationController],
	providers: [NotificationService],
	exports: [NotificationService],
})
export class NotificationsModule { }
