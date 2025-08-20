import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  FACEBOOK_ADS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from 'src/common/constants/facebook.constants';
import { buildCacheKey } from 'src/common/helper/build-cache-key.helper';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from '../../facebook-ad-accounts/facebook-ad-accounts.service';
import { ListFacebookAdsDto } from './dto/list-facebook-ads.dto';
import { FacebookAd } from './types/facebook-ads.type';
import { QuickAdsDto } from './dto';
import { HttpResult } from 'src/common/dto/http-result.dto';

@Injectable()
export class FacebookAdsService {
  private readonly logger = new Logger(FacebookAdsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  /**
   * Lấy danh sách Ads của 1 Ad Account.
   *
   * - Endpoint: /{ad_account_id}/ads
   * - Query:
   *   + fields: danh sách trường (mặc định FACEBOOK_ADS_FIELDS)
   *   + limit: mặc định FACEBOOK_DEFAULT_LIMIT
   *   + after/before: phân trang
   *   + status/effective_status: lọc trạng thái
   *   + adsetId/campaignId: lọc qua filtering
   *   + search: lọc client-side theo tên
   */
  async getAds(
    userId: number,
    dto: ListFacebookAdsDto,
  ): Promise<FacebookResponse<FacebookAd>> {
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
    );

    if (!token) {
      throw new BadRequestException(
        'Missing Facebook access token for this user/account',
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.adsetId ?? dto.campaignId ?? dto.accountId}/ads`;

    // Base params
    const params: Record<string, string | number | string[] | undefined> = {
      access_token: token,
      fields: dto.fields ?? FACEBOOK_ADS_FIELDS,
      limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
    };

    if (dto.after) params.after = dto.after;
    if (dto.before) params.before = dto.before;

    const cacheKey = buildCacheKey('facebook:ads', {
      url,
      params,
      token,
      userId,
      internalAccountId: dto.internalAccountId,
      accountId: dto.accountId,
    });

    // Check cache
    const cached =
      await this.cacheService.get<FacebookResponse<FacebookAd>>(cacheKey);
    if (cached) {
      this.logger.debug('Get Ad from Cache');
      return cached;
    }

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAd>
      >(url, {
        params,
        headers: { 'Cache-Control': 'no-store' },
      });

      let result = data;
      if (dto.search?.trim()) {
        const q = dto.search.trim().toLowerCase();
        result = {
          ...data,
          data: (data.data ?? []).filter((it) =>
            String(it.name ?? '')
              .toLowerCase()
              .includes(q),
          ),
        };
      }

      await this.cacheService.set(cacheKey, result, {
        ttlSeconds: 300,
        tags: ['facebook:ads'],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async createQuickAds(userId: number, dto: QuickAdsDto): Promise<HttpResult> {
    // Lấy token quản lý quảng cáo
    const adsToken = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
    );
    if (!adsToken)
      throw new BadRequestException('Missing Facebook access token');

    // Hỗ trợ cả 2 kiểu DTO (đã tách hoặc cũ)
    const campaignName =
      (dto as any).campaign?.name ?? (dto as any).campaignName;
    const objective =
      (dto as any).campaign?.objective ?? (dto as any).objective;

    if (!campaignName || !objective) {
      throw new BadRequestException('Missing campaign.name/objective');
    }

    const adsetName = (dto as any).adset?.name ?? (dto as any).adsetName;
    const dailyBudget =
      (dto as any).adset?.dailyBudget ?? (dto as any).dailyBudget;

    const geoCountries =
      (dto as any).adset?.geoCountries ?? (dto as any).geoCountries;
    const ageMin = (dto as any).adset?.ageMin ?? (dto as any).ageMin;
    const ageMax = (dto as any).adset?.ageMax ?? (dto as any).ageMax;
    const genders = (dto as any).adset?.genders ?? (dto as any).genders;

    if (!adsetName || !dailyBudget) {
      throw new BadRequestException('Missing adset.name/dailyBudget');
    }

    try {
      // 1) Campaign (PAUSED)
      const campaignId = await this.createCampaign(
        dto.adAccountId,
        adsToken,
        campaignName,
        objective,
      );

      // 2) Adset (PAUSED)
      const adsetPayload: Record<string, any> = {
        name: adsetName,
        campaign_id: campaignId,
        daily_budget: String(dailyBudget),
        billing_event: 'IMPRESSIONS',
        optimization_goal: 'POST_ENGAGEMENT',
        bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
        destination_type: 'WEBSITE',
        targeting: {
          geo_locations: geoCountries ? { countries: geoCountries } : undefined,
          age_min: ageMin,
          age_max: ageMax,
          genders,
          targeting_automation: {
            advantage_audience: 0,
          },
        },
        status: 'PAUSED',
      };
      const adsetId = await this.createAdset(
        dto.adAccountId,
        adsToken,
        adsetPayload,
      );

      // Trả kết quả ngay
      return {
        success: true,
        message: '',
        data: {
          campaignId,
          adsetId,
        },
      };
    } catch (e) {
      handleFacebookApiError(e);
    }
  }

  private async createCampaign(
    adAccountId: string,
    token: string,
    name: string,
    objective: string,
    specialCats: Array<
      'CREDIT' | 'EMPLOYMENT' | 'HOUSING' | 'ISSUES_ELECTIONS_POLITICS'
    > = [],
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/campaigns`;

    const body = {
      access_token: token,
      name,
      objective,
      status: 'PAUSED',
      special_ad_categories: specialCats,
    };

    const { data } = await this.http.axiosRef.post(url, body, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
    return data.id as string;
  }

  private async createAdset(
    adAccountId: string,
    token: string,
    payload: Record<string, any>,
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/adsets`;
    const body = {
      access_token: token,
      ...payload,
    };

    console.log(body);

    const { data } = await this.http.axiosRef.post(url, body, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
    return data.id as string;
  }
}
