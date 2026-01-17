import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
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

  async execute(userId: string, channelId: string, options?: { includeAllMembers?: boolean }): Promise<Channel> {
    const suffix = options?.includeAllMembers ? ':all_members' : '';
    const cacheKey = `channel:userId_${userId}:channelId_${channelId}${suffix}`;
    const ttlSeconds = 3600;

    return await this.cacheService.getOrSet(
      cacheKey,
      async () => {
        const query = this.channelRepo
          .createQueryBuilder("channel")
          .leftJoinAndSelect("channel.accountChannels", "accountChannel")
          .leftJoinAndSelect("accountChannel.user", "user")
          .where("channel.id = :channelId", { channelId });

        if (!options?.includeAllMembers) {
           query.andWhere("accountChannel.userId = :userId", { userId });
        }

        const channel = await query.getOne();

        if (!channel) {
          throw new NotFoundException(
            "Channel không tồn tại hoặc không thuộc về người dùng",
          );
        }

        if (options?.includeAllMembers) {
             const isMember = channel.accountChannels.some(ac => ac.userId === userId);
             if (!isMember) {
                throw new ForbiddenException("Bạn không có quyền truy cập channel này");
             }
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