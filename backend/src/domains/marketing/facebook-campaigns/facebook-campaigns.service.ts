import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import {
  FACEBOOK_CAMPAIGNS_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from "src/common/constants/facebook.constants";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookResponse } from "src/domains/facebook/types/facebook-response.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookAdAccountsService } from "./../../facebook-ad-accounts/facebook-ad-accounts.service";
import { ListFacebookCampaignsDto } from "./dto/list-facebook-campaign.dto";
import { FacebookCampaign } from "../../facebook/types/facebook-campaign.type";
import { CreateFacebookCampaignDto } from "./dto/create-facebook-campaign.dto";
import { TTL_DEFAULT } from "src/common/constants/cache.constants";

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
    userId: number,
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
      this.logger.debug("Get Campaign From Cache");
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

  /**
   * Tạo 1 Campaign (thường để PAUSED) cho ad account.
   * - Lấy access_token theo userId + internalAccountId
   * - POST Graph API: { name, objective, status, special_ad_categories, ... }
   * - Không cache; có thể xoá cache list bằng tag nếu hệ thống hỗ trợ.
   */
  async createCampaign(
    userId: number,
    dto: CreateFacebookCampaignDto,
  ): Promise<{ id: string }> {
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
    );
    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.accountId}/campaigns`;

    // Body gửi lên Graph (JSON)
    const body: Record<string, any> = {
      name: dto.name,
      objective: dto.objective,
      status: dto.status ?? "PAUSED",
      special_ad_categories: dto.special_ad_categories ?? [],
    };
    if (dto.special_ad_category_country) {
      body.special_ad_category_country = dto.special_ad_category_country;
    }

    // Log (ẩn token)
    this.logger.debug(
      `[FB] Create Campaign -> ${url} ${JSON.stringify({ ...body, access_token: "***" })}`,
    );

    try {
      const { data } = await this.http.axiosRef.post<{ id: string }>(
        url,
        body,
        {
          params: { access_token: token },
          headers: { "Cache-Control": "no-store" },
        },
      );

      await this.cacheService.deleteKeysByTag("facebook:campaigns");

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
