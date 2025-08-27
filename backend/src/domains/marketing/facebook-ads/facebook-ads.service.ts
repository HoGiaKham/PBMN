import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  FACEBOOK_ADS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from 'src/common/constants/facebook.constants';
import { HttpResult } from 'src/common/dto/http-result.dto';
import { buildCacheKey } from 'src/common/helper/build-cache-key.helper';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from '../../facebook-ad-accounts/facebook-ad-accounts.service';
import { QuickAdsDto } from './dto';
import { ListFacebookAdsDto } from './dto/list-facebook-ads.dto';
import { FacebookAd } from '../../facebook/types/facebook-ad.type';
import { NotificationService } from 'src/domains/notifications/notifications.service';
import { NotificationGateway } from 'src/interfaces/websocket/gateways/notification.gateway';
import { NotificationType } from 'src/domains/notifications/enums/notification-type.enum';
import { TTL_DEFAULT } from 'src/common/constants/cache.constants';

@Injectable()
export class FacebookAdsService {
  private readonly logger = new Logger(FacebookAdsService.name);

  // private GRAPH = 'https://graph.facebook.com/v19.0';
  // private GRAPH_VIDEO = 'https://graph-video.facebook.com/v19.0';

  constructor(
    private readonly notificationService: NotificationService,
    private readonly notificationGateway: NotificationGateway,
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
        ttlSeconds: TTL_DEFAULT,
        tags: ['facebook:ads'],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async createQuickAds(userId: number, dto: QuickAdsDto): Promise<HttpResult> {
    console.dir({ dto }, { depth: null });

    const accessToken = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
      dto.internalAdChannelId,
    );
    if (!accessToken) {
      throw new BadRequestException('Missing Facebook access token');
    }

    try {
      const campaignPayload = {
        name: dto.campaignName,
        objective: dto.campaignObjective,
        special_ad_categories: [],
        status: 'PAUSED',
      };
      // 1. Campaign: validate → create
      await this.createCampaign(
        dto.adAccountId,
        accessToken,
        campaignPayload,
        true,
      ); // validate only

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            key: 'campaign',
            status: 'validated',
            content: 'Validate chiến dịch thành công',
          },
        } as any,
        'create-ad',
      );

      const campaignId = await this.createCampaign(
        dto.adAccountId,
        accessToken,
        campaignPayload,
        false,
      );

      this.cacheService.deleteKeysByTag('facebook:campaigns');

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            id: campaignId,
            key: 'campaign',
            status: 'success',
            content: 'Tạo chiến dịch thành công',
          },
        } as any,
        'create-ad',
      );

      // 2. Adset: validate → create
      const adsetPayload = {
        name: dto.adsetName,
        campaign_id: campaignId,
        daily_budget: String(dto.adsetDailyBudget),
        billing_event: dto.adsetBillingEvent,
        optimization_goal: dto.adsetOptimizationGoal,
        bid_strategy: dto.adsetBidStrategy,
        destination_type: dto.adsetDestinationType,
        promoted_object: dto.adsetPromotedObject ?? undefined,
        targeting: {
          // geo_locations: dto.targeting?.geo_locations
          //   ? { countries: dto.targeting?.geo_locations?.countries }
          //   : undefined,
          // age_min: dto.adsetAgeMin,
          // age_max: dto.adsetAgeMax,
          // genders: dto.adsetGenders,
          ...dto.targeting,
          targeting_automation: { advantage_audience: 0 },
        },
        status: 'PAUSED',
      };

      await this.createAdset(dto.adAccountId, accessToken, adsetPayload, true);

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            key: 'adset',
            status: 'validated',
            content: 'Validate nhóm quảng cáo thành công',
          },
        } as any,
        'create-ad',
      );

      const adsetId = await this.createAdset(
        dto.adAccountId,
        accessToken,
        adsetPayload,
        false,
      );

      this.cacheService.deleteKeysByTag('facebook:adsets');

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            id: adsetId,
            key: 'adset',
            status: 'success',
            content: 'Tạo nhóm quảng cáo thành công',
          },
        } as any,
        'create-ad',
      );

      // 3. Ad: validate → create
      const adPayload = {
        name: dto.adName,
        adset_id: adsetId,
        creative: { object_story_spec: dto.adCreative?.object_story_spec },
        status: 'PAUSED',
      };

      await this.createAd(dto.adAccountId, accessToken, adPayload, true);

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            key: 'ad',
            status: 'validated',
            content: 'Validate quảng cáo thành công',
          },
        } as any,
        'create-ad',
      );

      const adId = await this.createAd(
        dto.adAccountId,
        accessToken,
        adPayload,
        false,
      );

      this.cacheService.deleteKeysByTag('facebook:ads');

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            id: adId,
            key: 'ad',
            status: 'success',
            content: 'Tạo quảng cáo thành công',
          },
        } as any,
        'create-ad',
      );

      return {
        success: true,
        message: 'Tạo mới campaign/adset/ad thành công',
        data: { campaignId, adsetId, adId },
      };
    } catch (e) {
      try {
        handleFacebookApiError(e);
      } catch (error) {
        return {
          success: false,
          message: 'Tạo quick ads thất bại',
          data: { error },
        };
      }
    }
  }

  private async createCampaign(
    adAccountId: string,
    token: string,
    payload: any,
    validateOnly: boolean,
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/campaigns`;
    const body = { access_token: token, ...payload };
    const { data } = await this.http.axiosRef.post(url, body, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      params: validateOnly ? { execution_options: ['validate_only'] } : {},
    });
    return data.id;
  }

  private async createAdset(
    adAccountId: string,
    token: string,
    payload: any,
    validateOnly: boolean,
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/adsets`;
    const body = { access_token: token, ...payload };
    const { data } = await this.http.axiosRef.post(url, body, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      params: validateOnly ? { execution_options: ['validate_only'] } : {},
    });
    return data.id;
  }

  private async createAd(
    adAccountId: string,
    token: string,
    payload: any,
    validateOnly: boolean,
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/ads`;
    const body = { access_token: token, ...payload };
    const { data } = await this.http.axiosRef.post(url, body, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      params: validateOnly ? { execution_options: ['validate_only'] } : {},
    });
    return data.id;
  }
}
