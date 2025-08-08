import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Channel } from './entities/channel.entity';
import { ChannelsController } from './channels.controller';
import { ChannelsService } from './channels.service';
import { AccountChannel } from './entities/account-channel.entity';
import { AccountAdChannel } from './entities/account-ad-channel.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountChannel,
      AccountAdChannel,
    ])],
  providers: [ChannelsService],
  controllers: [ChannelsController],
  exports: [ChannelsService],
})
export class ChannelsModule { }
