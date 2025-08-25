import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountAdChannel } from './entities/account-ad-channel.entity';
import { AdChannel } from './entities/ad-channel.entity';

@Injectable()
export class AdChannelsService {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,

    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  async getAll(
    userId: number,
    accountId?: number,
    isActive?: boolean,
  ): Promise<AdChannel[]> {
    const qb = this.adChannelRepo
      .createQueryBuilder('adChannel')
      .innerJoinAndSelect(
        'adChannel.accountAdChannels',
        'acc',
        ` acc.userId = :userId 
          ${isActive !== undefined ? 'AND acc.isActive = :isActive' : ''}
          ${accountId !== undefined ? 'AND acc.accountId = :accountId' : ''}
        `,
        {
          userId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(accountId !== undefined ? { accountId } : {}),
        },
      )
      .orderBy('adChannel.createdAt', 'DESC');

    return qb.getMany();
  }

  async getById(userId: number, channelId: number): Promise<AdChannel> {
    const channel = await this.adChannelRepo
      .createQueryBuilder('channel')
      .leftJoinAndSelect('channel.accountChannels', 'accountChannel')
      .where('channel.id = :channelId', { channelId })
      .andWhere('accountChannel.userId = :userId', { userId })
      .getOne();

    if (!channel) {
      throw new NotFoundException(
        'Channel không tồn tại hoặc không thuộc về người dùng',
      );
    }

    return channel;
  }
}
