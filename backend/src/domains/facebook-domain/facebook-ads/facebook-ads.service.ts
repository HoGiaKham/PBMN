import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { FacebookAdsetsService } from "src/domains/facebook-domain/facebook-adsets/facebook-adsets.service";
import { CreateFacebookCampaignDto } from "src/domains/facebook-domain/facebook-campaigns/dto";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_ADS_FIELDS,
  FACEBOOK_ADS_FIELDS_DETAILED,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { CreateFacebookAdsetDto } from "../facebook-adsets/dto";
import { FacebookCampaignsService } from "../facebook-campaigns/facebook-campaigns.service";
import { QuickAdsDto } from "./dto";
import { CreateFacebookAdDto } from "./dto/create-facebook-ad.dto";
import { ListFacebookAdsDto } from "./dto/list-facebook-ads.dto";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookAd } from "../facebook/types";
import { UpdateFacebookCampaignStatusDto } from "../facebook/dto";

@Injectable()
export class FacebookAdsService {
  private readonly logger = new Logger(FacebookAdsService.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly notificationGateway: NotificationGateway,
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
    private readonly fbCampaignsService: FacebookCampaignsService,
    private readonly fbAdsetsService: FacebookAdsetsService,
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
        "Missing Facebook access token for this user/account",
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

    const cacheKey = buildCacheKey("facebook:ads", {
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
      this.logger.debug("Get Ad from Cache");
      return cached;
    }

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAd>
      >(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      let result = data;
      if (dto.search?.trim()) {
        const q = dto.search.trim().toLowerCase();
        result = {
          ...data,
          data: (data.data ?? []).filter((it) =>
            String(it.name ?? "")
              .toLowerCase()
              .includes(q),
          ),
        };
      }

      await this.cacheService.set(cacheKey, result, {
        ttlSeconds: TTL_DEFAULT,
        tags: ["facebook:ads"],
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
      throw new BadRequestException("Missing Facebook access token");
    }

    try {
      const campaignPayload: CreateFacebookCampaignDto = {
        accountId: dto.internalAccountId,
        adChannelId: dto.internalAdChannelId,
        providerAdChannelId: dto.adAccountId,
        validateOnly: true,
        accessToken,
        payload: {
          ...dto.campaign,
          id: dto.campaign.id ?? undefined,
          special_ad_categories: [],
        },
      };
      // 1. Campaign: validate → create
      await this.fbCampaignsService.createCampaign(userId, campaignPayload); // validate only

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            key: "campaign",
            status: "validated",
            content: "Validate chiến dịch thành công",
          },
        } as any,
        "create-ad",
      );

      campaignPayload.validateOnly = false;

      const campaignResult = await this.fbCampaignsService.createCampaign(
        userId,
        campaignPayload,
      );

      const campaignId =
        "id" in campaignResult ? campaignResult.id : campaignPayload.payload.id;

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            id: campaignId,
            key: "campaign",
            status: "success",
            content: "Tạo chiến dịch thành công",
          },
        } as any,
        "create-ad",
      );

      // 2. Adset: validate → create
      const adsetPayload: CreateFacebookAdsetDto = {
        accountId: dto.internalAccountId,
        adChannelId: dto.internalAdChannelId,
        providerAdChannelId: dto.adAccountId,
        validateOnly: true,
        accessToken,
        payload: {
          ...dto.adset,
          id: dto.adset.id ?? undefined,
          campaign_id: campaignId,
        },
      };

      await this.fbAdsetsService.createAdset(userId, adsetPayload); // validate only

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            key: "adset",
            status: "validated",
            content: "Validate nhóm quảng cáo thành công",
          },
        } as any,
        "create-ad",
      );

      adsetPayload.validateOnly = false;

      const adsetResult = await this.fbAdsetsService.createAdset(
        userId,
        adsetPayload,
      );

      const adsetId =
        "id" in adsetResult ? adsetResult.id : adsetPayload.payload.id;

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            id: adsetId,
            key: "adset",
            status: "success",
            content: "Tạo nhóm quảng cáo thành công",
          },
        } as any,
        "create-ad",
      );

      // 3. Ad: validate → create
      const adPayload: CreateFacebookAdDto = {
        accountId: dto.internalAccountId,
        adChannelId: dto.internalAdChannelId,
        providerAdChannelId: dto.adAccountId,
        validateOnly: true,
        accessToken,
        payload: {
          ...dto.ad,
          id: undefined,
          adset_id: adsetId,
        },
      };

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            key: "ad",
            status: "validated",
            content: "Validate quảng cáo thành công",
          },
        } as any,
        "create-ad",
      );

      adPayload.validateOnly = false;
      const { id: adId } = await this.createAd(userId, adPayload);

      this.notificationGateway.sendToUser(
        userId,
        {
          type: NotificationType.SUCCESS,
          meta: {
            id: adId,
            key: "ad",
            status: "success",
            content: "Tạo quảng cáo thành công",
          },
        } as any,
        "create-ad",
      );

      return {
        success: true,
        message: "Tạo mới campaign/adset/ad thành công",
        data: { campaignId, adsetId, adId },
      };
    } catch (e) {
      try {
        handleFacebookApiError(e);
      } catch (error) {
        return {
          success: false,
          message: "Tạo quick ads thất bại",
          data: { error },
        };
      }
    }
  }

  /**
   * Tạo 1 Ad (thường để PAUSED) cho ad account.
   * - Lấy access_token theo userId + internalAccountId
   * - POST Graph API: { name, objective, status, special_ad_categories, ... }
   * - Không cache; có thể xoá cache list bằng tag nếu hệ thống hỗ trợ.
   */
  async createAd(
    userId: number,
    dto: CreateFacebookAdDto,
  ): Promise<{ id: string }> {
    const token =
      dto.accessToken ||
      (await this.fbAdAccountsService.getAccessTokenById(
        userId,
        dto.accountId,
        dto.adChannelId,
      ));
    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.providerAdChannelId}/ads`;

    // Body gửi lên Graph (JSON)
    const body: Record<string, any> = {
      ...dto.payload,
      access_token: token,
    };

    try {
      const { data } = await this.http.axiosRef.post(url, body, {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
        params: dto.validateOnly
          ? { execution_options: ["validate_only"] }
          : {},
      });

      await this.cacheService.deleteKeysByTag("facebook:ads");

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  /**
   * Update status của một Campaign.
   * - Lấy access_token theo userId + internalAccountId
   * - POST Graph API: { status }
   * - Không cache; xoá cache list campaign theo tag
   */
  async updateAdStatus(
    userId: number,
    dto: UpdateFacebookCampaignStatusDto,
  ): Promise<HttpResult> {
    const token =
      dto.accessToken ||
      (await this.fbAdAccountsService.getAccessTokenById(
        userId,
        dto.accountId,
        dto.adChannelId,
      ));

    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.requestId}`;

    const body: Record<string, any> = {
      status: dto.status,
      access_token: token,
    };

    try {
      const { data } = await this.http.axiosRef.post(url, body, {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      });

      // clear cache
      await this.cacheService.deleteKeysByTag("facebook:ads");

      return { success: true, ...data };
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async getDetailAds(
    accessToken: string,
    ids: string[],
  ): Promise<FacebookResponse<FacebookAd>> {
    if (!ids?.length) {
      throw new BadRequestException("Danh sách ads trống");
    }

    const url = `${FACEBOOK_GRAPH_API_URL}`;

    const params: Record<string, any> = {
      ids: ids.join(","),
      access_token: accessToken,
      fields: FACEBOOK_ADS_FIELDS_DETAILED,
    };

    try {
      const { data } = await this.http.axiosRef.get<Record<string, FacebookAd>>(
        url,
        {
          params,
          headers: { "Cache-Control": "no-store" },
        },
      );

      // Facebook trả về object có key = id, value = ad detail
      const result: FacebookResponse<FacebookAd> = {
        data: Object.values(data),
        paging: undefined,
      };

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
