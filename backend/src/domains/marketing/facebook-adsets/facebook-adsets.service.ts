import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  FACEBOOK_ADSETS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from 'src/common/constants/facebook.constants';
import { buildCacheKey } from 'src/common/helper/build-cache-key.helper';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from '../../facebook-ad-accounts/facebook-ad-accounts.service';
import { ListFacebookAdsetsDto } from './dto/list-facebook-adset.dto';
import { FacebookAdset } from './types/facebook-adsets.type';

@Injectable()
export class FacebookAdsetsService {
  private readonly logger = new Logger(FacebookAdsetsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) { }

  /**
   * Lấy danh sách Adsets của 1 Ad Account.
   *
   * - Endpoint: /{ad_account_id}/adsets
   * - Query:
   *   + fields: danh sách trường (mặc định FACEBOOK_ADSETS_FIELDS)
   *   + limit: mặc định FACEBOOK_DEFAULT_LIMIT
   *   + after/before: phân trang
   *   + status / effective_status: lọc trạng thái
   *   + campaignId: lọc theo campaign qua tham số `filtering`
   *   + search: lọc client-side theo tên
   */
  async getAdsets(
    userId: number,
    dto: ListFacebookAdsetsDto,
  ): Promise<FacebookResponse<FacebookAdset>> {
    // Lấy access token theo user + internalAccountId
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
    );
    if (!token) {
      throw new BadRequestException(
        'Missing Facebook access token for this user/account',
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.accountId}/adsets`;

    // Base params
    const params: Record<string, string | number | string[] | undefined> = {
      access_token: token,
      fields: dto.fields ?? FACEBOOK_ADSETS_FIELDS,
      limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
    };

    if (dto.after) params.after = dto.after;
    if (dto.before) params.before = dto.before;

    const cacheKey = buildCacheKey('facebook:adsets', {
      url,
      params,
      token, // token tham gia cache key để tránh lẫn người dùng
      userId,
      internalAccountId: dto.internalAccountId,
      accountId: dto.accountId,
    });

    // Cache
    const cached =
      await this.cacheService.get<FacebookResponse<FacebookAdset>>(cacheKey);
    if (cached) {
      this.logger.debug('Get Adsets From Cache');
      return cached;
    }

    this.logger.log(
      `Fetching adsets for ${dto.accountId} with params=${JSON.stringify(
        { ...params, access_token: '***' },
      )}`,
    );

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAdset>
      >(url, {
        params,
        headers: { 'Cache-Control': 'no-store' },
      });

      // Client-side search theo name (nếu có)
      let result = data;
      if (dto.search?.trim()) {
        const q = dto.search.trim().toLowerCase();
        result = {
          ...data,
          data: (data.data ?? []).filter((it) =>
            String(it.name ?? '').toLowerCase().includes(q),
          ),
        };
      }

      await this.cacheService.set(cacheKey, result, {
        ttlSeconds: 600,
        tags: ['facebook:adsets'],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
