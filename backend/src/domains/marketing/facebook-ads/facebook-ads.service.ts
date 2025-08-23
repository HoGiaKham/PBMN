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

@Injectable()
export class FacebookAdsService {
  private readonly logger = new Logger(FacebookAdsService.name);

  private GRAPH = 'https://graph.facebook.com/v19.0';
  private GRAPH_VIDEO = 'https://graph-video.facebook.com/v19.0';

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) { }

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
    const { campaign, adset, ad } = dto
    // Lấy token quản lý quảng cáo
    const accessToken = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
      dto.internalAdChannelId,
    );

    if (!accessToken) {
      throw new BadRequestException('Missing Facebook access token');
    }

    if (!campaign.name || !campaign.objective) {
      throw new BadRequestException('Missing campaign.name/objective');
    }

    if (!adset.name || !adset.dailyBudget) {
      throw new BadRequestException('Missing adset.name/dailyBudget');
    }

    if (!ad.name) {
      throw new BadRequestException('Missing adset.name/dailyBudget');
    }

    try {

      // 1. Campaign (PAUSED)
      const campaignPayload: Record<string, any> = {
        name: campaign.name,
        objective: campaign.objective,
        special_ad_categories: [],
        status: 'PAUSED',
      };

      const campaignId = await this.createCampaign(dto.adAccountId, accessToken, campaignPayload);

      // 2. Adset (PAUSED)
      const adsetPayload: Record<string, any> = {
        name: adset.name,
        campaign_id: campaignId,
        daily_budget: String(adset.dailyBudget),
        billing_event: adset.billingEvent,
        optimization_goal: adset.optimizationGoal,
        bid_strategy: adset.bidStrategy,
        destination_type: adset.destinationType,
        promoted_object: adset.promotedObject ? {
          page_id: adset.promotedObject.page_id
        } : undefined,
        targeting: {
          geo_locations: adset.geoCountries ? { countries: adset.geoCountries } : undefined,
          age_min: adset.ageMin,
          age_max: adset.ageMax,
          genders: adset.genders,
          targeting_automation: {
            advantage_audience: 0,
          },
        },
        status: 'PAUSED',
      };

      const adsetId = await this.createAdset(dto.adAccountId, accessToken, adsetPayload);

      const fileUrl = 'https://ads.phanbonmiennam.net/api/api/files/1755853894821-999137060.mp4';
      const videoId = await this.uploadVideoByUrl(dto.adAccountId, accessToken, fileUrl);

      console.log('videoId', videoId);

      // 2) (khuyến nghị) chờ xử lý xong
      // await this.waitVideoReady(videoId, accessToken);

      // 3. Ad (PAUSED)
      const creativePayload: Record<string, any> = {
        name: `Creative - ${adset.name}`,
        object_story_spec: {
          page_id: adset.promotedObject?.page_id,
          video_data: {
            video_id: videoId,
            title: `Video - ${adset.name}`,
            message: 'Khám phá thêm tại Trang của chúng tôi!',
            call_to_action: {
              type: 'LEARN_MORE',
              value: { link: 'https://ads.phanbonmiennam.net' },
            },
            image_url: 'https://icons.iconarchive.com/icons/papirus-team/papirus-status/512/avatar-default-icon.png',

            // tùy chọn:
            // image_url: 'https://.../thumbnail.jpg',
            // caption: 'Mô tả ngắn',
          },
          // link_data: {
          //   message: 'Khám phá thêm tại Trang của chúng tôi!',
          //   link: `http://ads.phanbonmiennam.net`,
          //   call_to_action: {
          //     type: 'LEARN_MORE',
          //     value: { link: `http://ads.phanbonmiennam.net` },
          //   },
          // },
        }
      };

      const creativeId = await this.createCreative(dto.adAccountId, accessToken, creativePayload);


      const adPayload: Record<string, any> = {
        name: ad.name,
        adset_id: adsetId,
        creative: { creative_id: creativeId },
        status: 'PAUSED',
      };
      const adId = await this.createAd(dto.adAccountId, accessToken, adPayload);

      // Trả kết quả ngay
      return {
        success: true,
        message: 'Tạo mới chiến dịch/nhóm quảng cáo/quảng cáo thành công',
        data: {
          campaignId,
          adsetId,
          creativeId,
          adId
        },
      };
    } catch (e) {
      handleFacebookApiError(e);
    }
  }

  private async createCampaign(
    adAccountId: string,
    token: string,
    payload: Record<string, any>,
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/campaigns`;
    const body = { access_token: token, ...payload };
    const { data } = await this.http.axiosRef.post(url, body, {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
    return data.id as string;
  }

  private async createAdset(
    adAccountId: string,
    token: string,
    payload: Record<string, any>,
  ) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/adsets`;
    const body = { access_token: token, ...payload };
    const { data } = await this.http.axiosRef.post(url, body, {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
    return data.id as string;
  }

  private async createCreative(adAccountId: string, token: string, payload: Record<string, any>) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/adcreatives`;
    const body = { access_token: token, ...payload };
    const { data } = await this.http.axiosRef.post(url, body, {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
    return data.id as string; // creative_id
  }

  private async createAd(adAccountId: string, token: string, payload: Record<string, any>) {
    const url = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/ads`;
    const body = { access_token: token, ...payload };
    const { data } = await this.http.axiosRef.post(url, body, {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
    return data.id as string;
  }

  private async uploadVideoByUrl(
    adAccountId: string,
    accessToken: string,
    fileUrl: string,
  ): Promise<string> {
    const url = `${this.GRAPH_VIDEO}/${adAccountId}/advideos`;
    const body = new URLSearchParams();
    body.set('access_token', accessToken);
    body.set('file_url', fileUrl);

    const { data } = await this.http.axiosRef.post(url, body.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    console.log(data);

    return data.id as string;
  }

  private async waitVideoReady(videoId: string, accessToken: string) {
    while (true) {
      const { data } = await this.http.axiosRef.get(
        `${this.GRAPH}/${videoId}`,
        { params: { fields: 'status,processing_progress', access_token: accessToken } }
      );
      const status = data?.status?.video_status;
      const progress = data?.status?.processing_progress ?? data?.processing_progress ?? 0;
      if (status === 'ready' || progress >= 100) return;
      if (status === 'error' || data?.status?.error_code) {
        throw new Error('Facebook video processing failed');
      }
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}
