import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import { Repository } from "typeorm";

@Injectable()
export class GetAccessTokenByIdUseCase {
  private readonly logger = new Logger(GetAccessTokenByIdUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  /**
   * Lấy accessToken của user + accountId từ bảng account_ad_channel.
   *
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @param adChannelId - ID ad channel (optional)
   * @returns accessToken (string) hoặc undefined nếu không tìm thấy
   */
  async execute(
    userId: string,
    accountId: string,
    adChannelId?: string,
  ): Promise<string | undefined> {
    try {
      const cacheKey = `ad-account:access-token:${userId}:${accountId}:${adChannelId || 'ad-channel-all'}`;

      // Kiểm tra cache
      const cached = await this.cacheService.get<string | undefined>(cacheKey);

      if (cached) return cached;

      const record = await this.accountAdChannelRepo.findOne({
        where: {
          userId,
          accountId,
          ...(adChannelId ? { adChannelId: adChannelId } : {}),
        },
        select: ["accessToken"],
      });

      await this.cacheService.set(cacheKey, record?.accessToken, {
        ttlSeconds: TTL_DEFAULT,
        tags: [`ad-account:access-token:${userId}:${accountId}`],
      });

      return record?.accessToken;
    } catch (error) {
      this.logger.error(
        `Error fetching accessToken: ${error.message}`,
        error.stack,
      );
      return undefined;
    }
  }
}

