import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { FacebookAdAccountsService } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_ADS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { ListFacebookAdsDto } from "../dto/list-facebook-ads.dto";

/**
 * Use case: Lấy danh sách Ads của 1 Ad Account
 */
@Injectable()
export class GetAdsUseCase {
  private readonly logger = new Logger(GetAdsUseCase.name);

  constructor(
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    userId: string,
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

    // Filter theo effective_status nếu có
    if (dto.effective_status) {
      // Tạo filtering array cho Facebook API
      // Hỗ trợ nhiều giá trị cách nhau bằng dấu phẩy (ví dụ: "ACTIVE,PAUSED")
      const statusValues = dto.effective_status
        .split(",")
        .map((s) => s.trim().toUpperCase());

      params.filtering = JSON.stringify([
        {
          field: "effective_status",
          operator: "IN",
          value: statusValues,
        },
      ]);
    }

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
}
