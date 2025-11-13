import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import {
  FacebookAd,
  FacebookAdset,
  FacebookCampaign,
} from "src/domains/facebook-domain/facebook/types";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  FACEBOOK_CAMPAIGNS_QUERY,
  TTL_DEFAULT,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_CAMPAIGNS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";
import { GetCampaignChildrenDto } from "./dto";
import { CreateFacebookCampaignDto } from "./dto/create-facebook-campaign.dto";
import { ListFacebookCampaignsDto } from "./dto/list-facebook-campaign.dto";
import { CampaignChildrenResult } from "./types";
import {
  FacebookRequestDto,
  UpdateFacebookCampaignStatusDto,
} from "../facebook/dto";

@Injectable()
export class FacebookCampaignsService {
  private readonly logger = new Logger(FacebookCampaignsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  /**
   * Lấy danh sách Campaigns của một Facebook Ad Account thông qua Graph API.
   *
   * Quy trình:
   * 1. Xây dựng URL endpoint: `${FACEBOOK_GRAPH_API_URL}/{accountId}/campaigns`
   *    - `accountId` có thể ở dạng `act_1234567890` hoặc chỉ số ID.
   * 2. Chuẩn bị tham số query (`params`) cho API:
   *    - `fields`: danh sách field cần lấy (được định nghĩa trong constant `FACEBOOK_CAMPAIGNS_FIELDS`)
   *    - `limit`: số lượng bản ghi tối đa (dùng default từ constant `FACEBOOK_DEFAULT_LIMIT` nếu không truyền)
   *    - Các filter: `after`, `before`, `status`, `effective_status`, `objective` nếu có trong DTO.
   * 3. Log lại thông tin request (che access_token khi log).
   * 4. Gọi API Facebook Marketing bằng axiosRef.
   * 5. Nếu DTO có `search` → filter kết quả theo tên campaign (client-side filtering).
   * 6. Trả về object gồm:
   *    - `data`: danh sách campaign đã filter (nếu có)
   *    - `paging`: thông tin phân trang của Facebook API (nếu có)
   * 7. Nếu lỗi → gọi `handleFacebookApiError` để xử lý và ném lỗi phù hợp.
   *
   * @param userId - ID người dùng nội bộ (hiện chưa dùng trong hàm, có thể để dành cho cache/quyền hạn sau này)
   * @param dto - Dữ liệu query (ListFacebookCampaignsDto)
   */
  async getCampaigns(
    userId: string,
    dto: ListFacebookCampaignsDto,
  ): Promise<FacebookResponse<FacebookCampaign>> {
    // Lấy access token theo user + internalAccountId (tài khoản nội bộ)
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
    );

    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    // Endpoint campaigns
    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.accountId}/campaigns`;

    // Query params với kiểu chặt chẽ
    const params: Record<string, string | number | string[] | undefined> = {
      access_token: token,
      fields: dto.fields ?? FACEBOOK_CAMPAIGNS_FIELDS,
      limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
    };

    if (dto.after) params.after = dto.after;
    if (dto.before) params.before = dto.before;

    const cacheKey = buildCacheKey("facebook:campaigns", {
      url,
      params,
      token,
      userId,
      internalAccountId: dto.internalAccountId,
      accountId: dto.accountId,
    });

    const cached =
      await this.cacheService.get<FacebookResponse<FacebookCampaign>>(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      // Gọi Graph API với generic type để nhận đúng kiểu dữ liệu
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookCampaign>
      >(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: [`facebook:campaigns`],
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async getCampaignDetail(
    userId: string,
    campaignId: string,
    dto: FacebookRequestDto,
  ): Promise<FacebookCampaign> {
    if (!dto.internalAccountId || !dto.internalAdChannelId)
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );

    // Lấy access token theo user + internalAccountId (tài khoản nội bộ)
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
      dto.internalAdChannelId,
    );

    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    // Endpoint cho 1 campaign cụ thể
    const url = `${FACEBOOK_GRAPH_API_URL}/${campaignId}`;

    // Query params
    const params: Record<string, string | number | undefined> = {
      access_token: token,
      fields: dto.fields ?? FACEBOOK_CAMPAIGNS_FIELDS,
    };

    // Cache key riêng cho campaign này
    const cacheKey = buildCacheKey(
      `${FACEBOOK_CAMPAIGNS_QUERY}:detail:${campaignId}`,
      {
        url,
        params,
        token,
        userId,
        internalAccountId: dto.internalAccountId,
        internalAdChannelId: dto.internalAdChannelId,
        campaignId,
      },
    );

    const cached = await this.cacheService.get<FacebookCampaign>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // Gọi Graph API để lấy chi tiết 1 campaign
      const { data } = await this.http.axiosRef.get<FacebookCampaign>(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: [FACEBOOK_CAMPAIGNS_QUERY, `${FACEBOOK_CAMPAIGNS_QUERY}:detail`],
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  /**
   * Tạo 1 Campaign (thường để PAUSED) cho ad account.
   * - Lấy access_token theo userId + internalAccountId
   * - POST Graph API: { name, objective, status, special_ad_categories, ... }
   * - Không cache; có thể xoá cache list bằng tag nếu hệ thống hỗ trợ.
   */
  async createCampaign(
    userId: string,
    dto: CreateFacebookCampaignDto,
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
      : `${FACEBOOK_GRAPH_API_URL}/${dto.providerAdChannelId}/campaigns`;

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

      await this.cacheService.deleteKeysByTag("facebook:campaigns");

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
  async updateCampaignStatus(
    userId: string,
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
      await this.cacheService.deleteKeysByTag("facebook:campaigns");

      return { success: true, ...data };
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  /**
   * Lấy toàn bộ adsets + ads (đầy đủ fields theo constants hoặc override) thuộc 1 campaign.
   * Tự động paginate đến hết.
   */
  async getChildren(
    userId: string,
    dto: GetCampaignChildrenDto,
  ): Promise<CampaignChildrenResult> {
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
      dto.internalChannelId,
    );

    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }
    const campaignFieldsStr =
      "id,name,objective,status,effective_status,start_time,stop_time,created_time,updated_time";

    const adsetFieldsStr =
      "id,name,campaign_id,status,effective_status,start_time,end_time,daily_budget,lifetime_budget,optimization_goal,bid_strategy,attribution_spec,created_time,updated_time";

    const adFieldsStr =
      "id,name,adset_id,campaign_id,status,effective_status,configured_status,creative{effective_object_story_id,object_story_spec},updated_time";

    const limitPerPage = 200;

    // ===== endpoints
    const campaignUrl = `${FACEBOOK_GRAPH_API_URL}/${dto.campaignId}`; // ✅ object
    const adsetsUrl = `${FACEBOOK_GRAPH_API_URL}/${dto.campaignId}/adsets`; // edge
    const adsUrl = `${FACEBOOK_GRAPH_API_URL}/${dto.campaignId}/ads`; // edge

    // ===== params
    const baseParams: Record<string, any> = {
      access_token: token,
    };
    const campaignParams: Record<string, any> = {
      ...baseParams,
      fields: campaignFieldsStr,
    };
    const edgeBaseParams: Record<string, any> = {
      access_token: token,
      limit: limitPerPage,
    };
    const adsetParams: Record<string, any> = {
      ...edgeBaseParams,
      fields: adsetFieldsStr,
    };
    const adsParams: Record<string, any> = {
      ...edgeBaseParams,
      fields: adFieldsStr,
    };

    const cacheKey = buildCacheKey("facebook:campaign:children", {
      campaignId: dto.campaignId,
      limitPerPage,
      userId,
      internalAccountId: dto.internalAccountId,
      campaignFields: campaignFieldsStr,
      adsetFields: adsetFieldsStr,
      adFields: adFieldsStr,
    });

    const cached =
      await this.cacheService.get<CampaignChildrenResult>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // song song: campaign (object) + adsets + ads (edge, auto paginate)
      const [campaign, adsets, ads] = await Promise.all([
        this.fetchCampaign(campaignUrl, campaignParams),
        this.fetchAllPages<FacebookAdset>(adsetsUrl, adsetParams),
        this.fetchAllPages<FacebookAd>(adsUrl, adsParams),
      ]);

      const adsByAdset = ads.reduce<Record<string, FacebookAd[]>>((acc, ad) => {
        const k = String(ad.adset_id ?? "");
        if (!k) return acc;
        (acc[k] ??= []).push(ad);
        return acc;
      }, {});

      const result: CampaignChildrenResult = {
        campaign,
        adsets,
        ads,
        adsByAdset,
      };

      await this.cacheService.set(cacheKey, result, {
        ttlSeconds: TTL_DEFAULT,
        tags: ["facebook:campaign:children"],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  private async fetchCampaign<T = any>(
    url: string,
    params: Record<string, any>,
  ): Promise<T> {
    const { data } = await this.http.axiosRef.get<T>(url, {
      params,
      headers: { "Cache-Control": "no-store" },
    });

    return data;
  }

  /** Auto paginate theo paging.next đến khi hết */
  private async fetchAllPages<T>(
    url: string,
    params: Record<string, any>,
  ): Promise<T[]> {
    const items: T[] = [];
    let nextUrl: string | null = this.buildUrlWithParams(url, params);

    while (nextUrl) {
      const { data } = await this.http.axiosRef.get<{
        data: T[];
        paging?: any;
      }>(nextUrl, {
        headers: { "Cache-Control": "no-store" },
      });

      if (Array.isArray(data?.data)) items.push(...data.data);
      nextUrl = data?.paging?.next ?? null;
    }

    return items;
  }

  private buildUrlWithParams(url: string, params: Record<string, any>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v)) v.forEach((vv) => qs.append(k, String(vv)));
      else qs.set(k, String(v));
    }
    return `${url}?${qs.toString()}`;
  }
}
