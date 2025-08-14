import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { FACEBOOK_CAMPAIGNS_FIELDS, FACEBOOK_DEFAULT_LIMIT, FACEBOOK_GRAPH_API_URL } from 'src/common/constants/facebook.constants';
import { buildCacheKey } from 'src/common/helper/build-cache-key.helper';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from './../../facebook-ad-accounts/facebook-ad-accounts.service';
import { ListFacebookCampaignsDto } from './dto/list-facebook-campaign.dto';
import { FacebookCampaign } from './types/facebook-campaigns.type';

@Injectable()
export class FacebookCampaignsService {
  private readonly logger = new Logger(FacebookCampaignsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) { }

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
  async getCampaigns(userId: number, dto: ListFacebookCampaignsDto): Promise<FacebookResponse<FacebookCampaign>> {
    // Lấy access token theo user + internalAccountId (tài khoản nội bộ)
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId
    );

    if (!token) {
      throw new BadRequestException('Missing Facebook access token for this user/account');
    }

    // Endpoint campaigns
    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.accountId}/campaigns`;

    // Query params với kiểu chặt chẽ
    const params: Record<string, string | number | string[] | undefined> = {
      access_token: token,
      fields: FACEBOOK_CAMPAIGNS_FIELDS,
      limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
    };

    if (dto.after) params.after = dto.after;
    if (dto.before) params.before = dto.before;
    if (dto.status) params.status = dto.status;
    if (dto.effective_status) params.effective_status = [dto.effective_status];
    if (dto.objective) params.objective = dto.objective;

    const cacheKey = buildCacheKey(
      'facebook:campaigns',
      { url, params, token, userId, internalAccountId: dto.internalAccountId, accountId: dto.accountId }
    );

    const cached = await this.cacheService.get<FacebookResponse<FacebookCampaign>>(cacheKey);

    if (cached) {
      return cached;
    }

    this.logger.log(
      `Fetching campaigns for ${dto.accountId} with params=${JSON.stringify({
        ...params,
        access_token: '***',
      })}`
    );

    try {
      // Gọi Graph API với generic type để nhận đúng kiểu dữ liệu
      const { data } = await this.http.axiosRef.get<FacebookResponse<FacebookCampaign>>(url, {
        params,
        headers: { 'Cache-Control': 'no-store' },
      });

      await this.cacheService.set(cacheKey, data, { ttlSeconds: 600, tags: [`facebook:campaigns`] });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
