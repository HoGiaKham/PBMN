import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountChannel } from './entities/account-channel.entity';
import { CreateOrUpdateChannelDto } from './dto/create-or-update-channel.dto';
import { Channel } from './entities/channel.entity';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,

    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  async getAll(
    userId: number,
    accountId?: number,
    isActive?: boolean,
  ): Promise<Channel[]> {
    const queryBuilder = this.channelRepo
      .createQueryBuilder('channel')
      .innerJoinAndSelect(
        'channel.accountChannels',
        'accountChannel',
        `
        accountChannel.userId = :userId
        ${isActive !== undefined ? 'AND accountChannel.isActive = :isActive' : ''}
        ${accountId !== undefined ? 'AND accountChannel.accountId = :accountId' : ''}
      `,
        {
          userId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(accountId !== undefined ? { accountId } : {}),
        },
      )
      .orderBy('channel.createdAt', 'DESC');
    return await queryBuilder.getMany();
  }

  async getById(userId: number, channelId: number): Promise<Channel> {
    const channel = await this.channelRepo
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

  async createOrUpdateMany(
    dtos: CreateOrUpdateChannelDto[],
  ): Promise<Channel[]> {
    const results: Channel[] = [];

    for (const dto of dtos) {
      // 1. Tìm channel theo providerId + provider
      let channel = await this.channelRepo.findOne({
        where: {
          providerId: dto.providerId,
          provider: dto.provider,
        },
      });

      // 2. Tạo hoặc cập nhật channel
      if (channel) {
        channel = this.channelRepo.merge(channel, dto); // chỉ merge các field hợp lệ trong Channel
      } else {
        channel = this.channelRepo.create(dto); // dto phải chỉ chứa field thuộc về Channel
      }

      const savedChannel = await this.channelRepo.save(channel);
      results.push(savedChannel);

      // 3. Kiểm tra tồn tại của bản ghi account_channel
      const existingAccountChannel = await this.accountChannelRepo.findOne({
        where: {
          accountId: dto.accountId,
          channelId: savedChannel.id,
          userId: dto.userId,
        },
      });

      if (existingAccountChannel) {
        // Đã tồn tại → cập nhật accessToken nếu cần
        await this.accountChannelRepo.update(
          { id: existingAccountChannel.id },
          { accessToken: dto.accessToken },
        );
      } else {
        // Chưa tồn tại → insert mới
        await this.accountChannelRepo.insert({
          accountId: dto.accountId,
          channelId: savedChannel.id,
          userId: dto.userId,
          accessToken: dto.accessToken,
        });
      }
    }

    return results;
  }

  async getAccessTokenForUserChannel(
    userId: number,
    channelId: number,
  ): Promise<string> {
    const record = await this.accountChannelRepo.findOne({
      where: {
        userId,
        channelId,
        isActive: true,
      },
    });

    if (!record || !record.accessToken) {
      throw new NotFoundException('Không tìm thấy accessToken hợp lệ cho user');
    }

    return record.accessToken;
  }
}
