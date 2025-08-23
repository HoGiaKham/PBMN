import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from '../../facebook-ad-accounts/facebook-ad-accounts.service';

@Injectable()
export class FacebookAdCreativesService {
  private readonly logger = new Logger(FacebookAdCreativesService.name);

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
 
}
