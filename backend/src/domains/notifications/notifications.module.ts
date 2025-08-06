import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationService } from './notifications.service';
import { WebsocketModule } from 'src/interfaces/websocket/websocket.module';

@Module({
	imports: [
		TypeOrmModule.forFeature([Notification]),
		WebsocketModule,
	],
	providers: [NotificationService],
	exports: [NotificationService],
})
export class NotificationsModule { }
