import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AxiosError } from 'axios';
import { createHash } from 'crypto';
import { FACEBOOK_AD_ACCOUNTS_ENDPOINT, FACEBOOK_AD_ACCOUNTS_FIELDS, FACEBOOK_DEFAULT_LIMIT } from 'src/common/constants/facebook.constants';
import { HttpResult } from 'src/common/dto/http-result.dto';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { Repository } from 'typeorm';
import { AccountUser } from '../accounts/entities/account-user.entity';
import { AccountAdChannel } from '../channels/entities/account-ad-channel.entity';
import { AdChannel } from '../channels/entities/ad-channel.entity';
import { AdChannelStatus } from '../channels/types/ad-channel-status.type';
import { ChannelProviderEnum } from '../channels/types/channel-provider.type';
import { FacebookResponse } from '../facebook/types/facebook-response.type';
import { FacebookAdAccount } from './types/facebook-ad-account.type';

@Injectable()
export class FacebookAdAccountsService {
  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
  ) { }

  /**
   * Lấy danh sách ad-accounts từ Graph API, có cache theo accessToken. 
   */
  async getAdAccounts(accessToken: string): Promise<FacebookResponse<FacebookAdAccount>> {
    if (!accessToken) {
      throw new BadRequestException('accessToken is required');
    }

    // Cache key nên cột chặt theo biến ảnh hưởng payload
    const tokenHash = createHash('md5').update(accessToken).digest('hex');
    const cacheKey = `facebook:adaccounts:${tokenHash}`;

    const cached = await this.cacheService.get<FacebookResponse<FacebookAdAccount>>(cacheKey);
    if (cached) return cached;

    try {
      const { data } = await this.http.axiosRef.get<FacebookResponse<FacebookAdAccount>>(
        FACEBOOK_AD_ACCOUNTS_ENDPOINT,
        {
          params: {
            access_token: accessToken,
            fields: FACEBOOK_AD_ACCOUNTS_FIELDS,
            limit: FACEBOOK_DEFAULT_LIMIT,
          },
          headers: { 'Cache-Control': 'no-store' },
        },
      );

      // Gắn tag riêng cho token để có thể invalidation theo user/token
      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: 600,
        tags: [`facebook:adaccounts`, `facebook:adaccounts:${tokenHash}`],
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error as AxiosError);
    }
  }

  /**
   * Lưu danh sách các accounts đươc chọn từ Facebook vào hệ thống nội bộ
   */
  async connectAdAccounts(userId: number, accountId: number, accounts: FacebookAdAccount[]): Promise<HttpResult> {
    if (!accounts?.length) {
      return { success: false, message: 'No ad accounts provided' };
    }

    await this.cacheService.deleteKeysByTag(`facebook:adaccounts`);

    const accountUser = await this.accountUserRepo.findOne({
      where: { userId, accountId },
    });

    for (const dto of accounts) {
      // 1. Tìm channel đã tồn tại theo providerId
      let channel = await this.adChannelRepo.findOne({
        where: {
          adProviderId: dto.id,
          provider: ChannelProviderEnum.FACEBOOK
        },
      });

      // 2. Nếu chưa có thì tạo mới channel
      if (!channel) {
        const newEntity = this.adChannelRepo.create({
          accountId: accountId,
          provider: ChannelProviderEnum.FACEBOOK_AD,
          adProviderId: dto.id,
          adProviderName: dto.name,
          status: AdChannelStatus.ACTIVE,
        });
        channel = await this.adChannelRepo.save(newEntity);
      }

      // 3. Kiểm tra accountAdChannel
      const existingAccountChannel = await this.accountAdChannelRepo.findOne({
        where: {
          userId,
          accountId: accountId,
          adChannelId: channel.id,
        },
      })

      if (existingAccountChannel) {
        // 4. Nếu tồn tại → cập nhật isActive = true + token mới (nếu cần)
        existingAccountChannel.isActive = true
        existingAccountChannel.accessToken = accountUser?.accessToken

        await this.accountAdChannelRepo.save(existingAccountChannel)
      } else {
        // 5. Nếu chưa có → tạo mới
        await this.accountAdChannelRepo.insert({
          userId,
          accountId,
          adChannelId: channel.id,
          accessToken: accountUser?.accessToken,
          isActive: true,
        })
      }
    }
    return { success: true, message: 'Ad accounts connected successfully' };
  }

}
