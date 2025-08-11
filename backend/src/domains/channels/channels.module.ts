import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Channel } from './entities/channel.entity';
import { ChannelsController } from './channels.controller';
import { ChannelsService } from './channels.service';
import { AccountChannel } from './entities/account-channel.entity';
import { AccountAdChannel } from './entities/account-ad-channel.entity';
import { AdChannelsController } from './ad-channels.controller';
import { AdChannelsService } from './ad-channels.service';
import { AdChannel } from './entities/ad-channel.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AdChannel,
      AccountChannel,
      AccountAdChannel,
    ])],
  providers: [
    ChannelsService,
    AdChannelsService,
  ],
  controllers: [
    ChannelsController,
    AdChannelsController,
  ],
  exports: [
    ChannelsService,
    AdChannelsService,],
})
export class ChannelsModule { }
