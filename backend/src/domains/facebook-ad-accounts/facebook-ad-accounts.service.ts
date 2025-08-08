import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { AxiosError } from 'axios';
import { HttpService } from '@nestjs/axios';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookResponse } from '../facebook/types/facebook-response.type';
import { FacebookAdAccount } from './types/facebook-ad-account.type';
import { FACEBOOK_AD_ACCOUNTS_ENDPOINT, FACEBOOK_AD_ACCOUNTS_FIELDS, FACEBOOK_DEFAULT_LIMIT } from 'src/common/constants/facebook.constants';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { HttpResult } from 'src/common/dto/http-result.dto';
import { ConnectFacebookAdAccountDto } from './dto/connect-ad-account.dto';

@Injectable()
export class FacebookAdAccountsService {
  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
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
  async connectAccount(userId: number, accounts: ConnectFacebookAdAccountDto[]): Promise<HttpResult> {
    console.log(userId, accounts);

    return { message: '', success: false };
  }
}
