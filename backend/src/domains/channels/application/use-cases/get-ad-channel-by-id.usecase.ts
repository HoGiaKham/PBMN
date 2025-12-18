import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannel } from "../../domain/entities/ad-channel.entity";

/**
 * Use case: Lấy ad channel theo ID với kiểm tra quyền user
 */
@Injectable()
export class GetAdChannelByIdUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
  ) {}

  async execute(userId: string, channelId: string): Promise<AdChannel> {
    const channel = await this.adChannelRepo
      .createQueryBuilder("channel")
      .leftJoinAndSelect("channel.accountChannels", "accountChannel")
      .where("channel.id = :channelId", { channelId })
      .andWhere("accountChannel.userId = :userId", { userId })
      .getOne();

    if (!channel) {
      throw new NotFoundException(
        "Channel không tồn tại hoặc không thuộc về người dùng",
      );
    }

    return channel;
  }
}

