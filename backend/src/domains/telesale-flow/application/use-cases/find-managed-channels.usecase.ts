import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel } from 'src/domains/channels/domain/entities/channel.entity';
import { AccountChannel } from 'src/domains/channels/domain/entities/account-channel.entity';
import { AccountChannelRole } from 'src/domains/channels/types/enums/account-channel-role.enum';
import { TelesalesFlowAssignmentChannelEntity } from '../../domain/entities/telesales-flow-assignment-channel.entity';

@Injectable()
export class FindManagedChannelsUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async execute(userId: string) {
    const query = this.channelRepo
      .createQueryBuilder('channel')
      
      .leftJoin(
        TelesalesFlowAssignmentChannelEntity,
        'flow_channel',
        'flow_channel.channel_id = channel.id',
      )
      
      .innerJoin(
        AccountChannel,
        'my_access',
        `my_access.channel_id = channel.id 
         AND my_access.user_id = :userId 
         AND my_access.roles::jsonb @> :role`,
        { 
          userId, 
          role: JSON.stringify([AccountChannelRole.AD_OWNER]) 
        }
      )

      .where('channel.provider = :provider', {
        provider: 'facebook', 
      })

      .select([
        'channel.id AS "id"',
        'channel.providerName AS "providerName"',
        'channel.providerId AS "providerId"',
        'channel.provider AS "provider"',
        'channel.providerCategory AS "providerCategory"',
        'channel.syncStatus AS "syncStatus"',
        'flow_channel.flow_id AS "flowId"',
        'my_access.user_id AS "ownerUserId"', 
      ])
      .distinct(true);

    return query.getRawMany();
  } 
}