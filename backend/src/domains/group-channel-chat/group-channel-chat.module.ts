import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm'; 
import { GroupChannelChat } from './entities/group-channel-chat.entity';
import { GroupChannelChatController } from './group-channel-chat.controller';
import { GroupChannelChatService } from './group-channel-chat.service';
import { Channel } from '../channels/entities/channel.entity';


@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      GroupChannelChat,
    ]),
  ],
  providers: [
    GroupChannelChatService,
  ],
  controllers: [
    GroupChannelChatController,
  ],
  exports: [
    GroupChannelChatService,
  ],
})
export class GroupChannelChatModule { }
