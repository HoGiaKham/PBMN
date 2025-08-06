import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationGateway } from '../../interfaces/websocket/gateways/notification.gateway';
import { AccountsService } from '../accounts/accounts.service';
import { AccountChannel } from '../accounts/entities/account-channel.entity';
import { ChannelsService } from '../channels/channels.service';
import { Channel } from '../channels/entities/channel.entity';
import { FacebookConversationEntity } from './entities/facebook-conversation.entity';


@Injectable()
export class FacebookConversationService {
  constructor(
    private readonly http: HttpService,
    private readonly accountService: AccountsService,
    private readonly channelService: ChannelsService,
    private readonly notificationGateway: NotificationGateway,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(FacebookConversationEntity)
    private readonly facebookConversationRepo: Repository<FacebookConversationEntity>,
  ) { }

}
