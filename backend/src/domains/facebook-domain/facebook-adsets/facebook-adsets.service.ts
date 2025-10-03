import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import {
  FACEBOOK_ADSETS_QUERY,
  TTL_DEFAULT,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_ADSETS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookAdset } from "../facebook/types";
import { CreateFacebookAdsetDto } from "./dto";
import { ListFacebookAdsetsDto } from "./dto/list-facebook-adset.dto";
import {
  FacebookRequestDto,
  UpdateFacebookCampaignStatusDto,
} from "../facebook/dto";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@Injectable()
export class FacebookAdsetsService {
  private readonly logger = new Logger(FacebookAdsetsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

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
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.campaignId ?? dto.accountId}/adsets`;

    // Base params
    const params: Record<string, string | number | string[] | undefined> = {
      access_token: token,
      fields: dto.fields ?? FACEBOOK_ADSETS_FIELDS,
      limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
    };

    if (dto.after) params.after = dto.after;
    if (dto.before) params.before = dto.before;

    const cacheKey = buildCacheKey("facebook:adsets", {
      url,
      params,
      token,
      userId,
      internalAccountId: dto.internalAccountId,
      accountId: dto.accountId,
    });

    // Cache
    const cached =
      await this.cacheService.get<FacebookResponse<FacebookAdset>>(cacheKey);

    if (cached) {
      this.logger.debug("Get Adset from Cache");
      return cached;
    }

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAdset>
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
        tags: ["facebook:adsets"],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async getAdsetDetail(
    userId: number,
    adsetId: string,
    dto: FacebookRequestDto,
  ): Promise<FacebookAdset> {
    // ✅ Check bắt buộc internalAccountId + internalAdChannelId
    if (!dto.internalAccountId || !dto.internalAdChannelId) {
      throw new BadRequestException(
        "Missing internalAccountId or internalAdChannelId in request",
      );
    }

    // ✅ Lấy token
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
      dto.internalAdChannelId, // 👈 bổ sung channelId nếu hàm hỗ trợ
    );

    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${adsetId}`;

    const params: Record<string, string> = {
      access_token: token,
      fields: dto.fields ?? "id,name,status,campaign_id,adset_schedule",
    };

    const cacheKey = buildCacheKey(
      `${FACEBOOK_ADSETS_QUERY}:detail:${adsetId}`,
      {
        url,
        params,
        userId,
        adsetId,
      },
    );

    const cached = await this.cacheService.get<FacebookAdset>(cacheKey);
    if (cached) return cached;

    try {
      const { data } = await this.http.axiosRef.get<FacebookAdset>(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: [FACEBOOK_ADSETS_QUERY, `${FACEBOOK_ADSETS_QUERY}:detail`],
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async createAdset(
    userId: number,
    dto: CreateFacebookAdsetDto,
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
    const isUpdate = !!dto.payload.id;
    const url = isUpdate
      ? `${FACEBOOK_GRAPH_API_URL}/${dto.payload.id}`
      : `${FACEBOOK_GRAPH_API_URL}/${dto.providerAdChannelId}/adsets`;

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

      await this.cacheService.deleteKeysByTag("facebook:adsets");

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
  async updateAdsetStatus(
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
      await this.cacheService.deleteKeysByTag("facebook:adsets");

      return { success: true, ...data };
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
