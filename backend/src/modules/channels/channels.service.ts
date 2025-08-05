import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel } from './entities/channel.entity';
import { CreateOrUpdateChannelDto } from './dto/create-or-update-channel.dto';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) { }

  async createOrUpdate(dto: CreateOrUpdateChannelDto): Promise<Channel> {
    const existing = await this.channelRepo.findOne({
      where: { pageId: dto.pageId, provider: dto.provider },
    });

    if (existing) {
      // Cập nhật
      const updated = this.channelRepo.merge(existing, dto);
      return await this.channelRepo.save(updated);
    }

    // Tạo mới
    const created = this.channelRepo.create(dto);
    return await this.channelRepo.save(created);
  }

  async getAll(): Promise<Channel[]> {
    return await this.channelRepo.find({
      order: { createdAt: 'DESC' },
    });
  }

  async getById(id: number): Promise<Channel | null> {
    return await this.channelRepo.findOne({ where: { id } });
  }

  async createOrUpdateMany(dtos: CreateOrUpdateChannelDto[]): Promise<Channel[]> {
    const tasks = dtos.map(async (dto) => {
      const existing = await this.channelRepo.findOne({
        where: { pageId: dto.pageId, provider: dto.provider, userId: dto.userId },
      });

      if (existing) {
        const updated = this.channelRepo.merge(existing, dto);
        return this.channelRepo.save(updated);
      } else {
        const created = this.channelRepo.create(dto);
        return this.channelRepo.save(created);
      }
    });

    return Promise.all(tasks);
  }
}
