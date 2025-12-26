import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { Channel } from "../../domain/entities/channel.entity";

/**
 * Use case: Lấy channel theo ID với cache 1 giờ
 */
@Injectable()
export class GetChannelByIdUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    private readonly cacheService: CacheService,
  ) { }

  async execute(userId: string, channelId: string): Promise<Channel> {
    const cacheKey = `channel:userId_${userId}:channelId_${channelId}`;
    const ttlSeconds = 3600;

    return await this.cacheService.getOrSet(
      cacheKey,
      async () => {
        const channel = await this.channelRepo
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
      },
      {
        tags: [`channel:userId_${userId}`],
        ttlSeconds
      },
    );
  }
}
