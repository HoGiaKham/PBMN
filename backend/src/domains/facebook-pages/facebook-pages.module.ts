import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookPagesController } from './facebook-pages.controller';
import { FacebookPagesService } from './facebook-pages.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Channel } from '../channels/entities/channel.entity';
import { AccountChannel } from '../channels/entities/account-channel.entity';
import { FacebookConversationEntity } from '../facebook-conversations/entities/facebook-conversation.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountChannel,
      FacebookConversationEntity,
    ]),
    NotificationsModule,
    HttpModule,
  ],
  controllers: [FacebookPagesController],
  providers: [FacebookPagesService],
})
export class FacebookPagesModule {}
