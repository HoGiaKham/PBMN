import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_INSIGHTS_FIELDS, // <- định nghĩa trong constants của bạn
} from "src/shared/value-objects/facebook.constants";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookAdAccountsService } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookInsight } from "src/domains/facebook-domain/facebook/types";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { GetFacebookInsightsDto } from "./dto";

@Injectable()
export class FacebookInsightsService {
  private readonly logger = new Logger(FacebookInsightsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  /**
   * Lấy Insights theo level (campaign/adset/ad) trong khoảng thời gian since-until.
   * Hỗ trợ: fields, breakdowns, time_increment, filtering (raw), hoặc filter nhanh theo campaign_ids/adset_ids/ad_ids.
   * Trả về dữ liệu + paging của Graph API. Có cache theo URL + params + user.
   */
  async getInsights(
    userId: number,
    dto: GetFacebookInsightsDto,
  ): Promise<FacebookResponse<FacebookInsight>> {
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
    );

    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.accountId}/insights`;

    // time_range là object JSON
    const timeRange = JSON.stringify({
      since: dto.since,
      until: dto.until,
    });

    // Xây params theo kiểu chặt chẽ
    const params: Record<string, string | number | undefined> = {
      access_token: token,
      level: dto.level,
      fields: dto.fields?.join(",") || FACEBOOK_INSIGHTS_FIELDS,
      time_range: timeRange,
      limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
    };

    if (dto.after) params.after = dto.after;
    if (dto.before) params.before = dto.before;
    if (dto.time_increment) params.time_increment = dto.time_increment;
    if (dto.breakdowns?.length) params.breakdowns = dto.breakdowns.join(",");

    // filtering: ưu tiên raw từ DTO; nếu không có sẽ build nhanh theo ids
    if (dto.filtering?.length) {
      params.filtering = JSON.stringify(dto.filtering);
    } else {
      const quickFilters: any[] = [];
      if (dto.campaign_ids?.length) {
        quickFilters.push({
          field: "campaign.id",
          operator: "IN",
          value: dto.campaign_ids,
        });
      }
      if (dto.adset_ids?.length) {
        quickFilters.push({
          field: "adset.id",
          operator: "IN",
          value: dto.adset_ids,
        });
      }
      if (dto.ad_ids?.length) {
        quickFilters.push({
          field: "ad.id",
          operator: "IN",
          value: dto.ad_ids,
        });
      }
      if (quickFilters.length) {
        params.filtering = JSON.stringify(quickFilters);
      }
    }

    // Cache key gồm URL + params (không log token thô)
    const cacheKey = buildCacheKey("facebook:insights", {
      url,
      params: { ...params, access_token: "***" },
      token,
      userId,
      internalAccountId: dto.internalAccountId,
      accountId: dto.accountId,
    });

    // const cached =
    //   await this.cacheService.get<FacebookResponse<FacebookInsight>>(cacheKey);
    // if (cached) {
    //   this.logger.debug("Get Insights From Cache");
    //   return cached;
    // }

    // Log request (ẩn token)
    this.logger.debug(
      `[FB] Insights -> ${url} ${JSON.stringify({
        ...params,
        access_token: "***",
      })}`,
    );

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookInsight>
      >(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: ["facebook:insights"],
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
