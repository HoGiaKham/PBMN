import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountChannel } from '../accounts/entities/account-channel.entity';
import { CreateOrUpdateChannelDto } from './dto/create-or-update-channel.dto';
import { Channel } from './entities/channel.entity';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,

    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) { }

  async getAll(userId: number): Promise<Channel[]> {
    return await this.channelRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  } 

  async createOrUpdateMany(dtos: CreateOrUpdateChannelDto[]): Promise<Channel[]> {
    const results: Channel[] = [];

    for (const dto of dtos) {
      // 1. Tìm channel (theo providerId + provider + userId)
      let channel = await this.channelRepo.findOne({
        where: {
          providerId: dto.providerId,
          provider: dto.provider,
          userId: dto.userId,
        },
      });

      // 2. Tạo hoặc cập nhật channel
      if (channel) {
        channel = this.channelRepo.merge(channel, dto);
      } else {
        channel = this.channelRepo.create(dto);
      }

      const savedChannel = await this.channelRepo.save(channel);
      results.push(savedChannel);

      // 3. Kiểm tra xem account_channel đã tồn tại chưa
      const exists = await this.accountChannelRepo.findOne({
        where: {
          accountId: dto.accountId,
          channelId: savedChannel.id,
        },
      });

      // 4. Nếu chưa tồn tại, insert bản ghi mới
      if (!exists) {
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

}
