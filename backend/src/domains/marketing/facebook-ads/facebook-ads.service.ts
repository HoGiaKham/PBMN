import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { FACEBOOK_DEFAULT_LIMIT, FACEBOOK_GRAPH_API_URL, FACEBOOK_ADS_FIELDS, } from 'src/common/constants/facebook.constants';
import { buildCacheKey } from 'src/common/helper/build-cache-key.helper';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from '../../facebook-ad-accounts/facebook-ad-accounts.service';
import { ListFacebookAdsDto } from './dto/list-facebook-ads.dto';
import { FacebookAd } from './types/facebook-ads.type';

@Injectable()
export class FacebookAdsService {
	private readonly logger = new Logger(FacebookAdsService.name);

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
	async getAds(userId: number, dto: ListFacebookAdsDto): Promise<FacebookResponse<FacebookAd>> {
		const token = await this.fbAdAccountsService.getAccessTokenById(userId, dto.internalAccountId);

		if (!token) {
			throw new BadRequestException('Missing Facebook access token for this user/account');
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
		const cached = await this.cacheService.get<FacebookResponse<FacebookAd>>(cacheKey);
		if (cached) {
			this.logger.debug('Get Ad from Cache')
			return cached;
		}

		try {
			const { data } = await this.http.axiosRef.get<FacebookResponse<FacebookAd>>(url, {
				params, headers: { 'Cache-Control': 'no-store' }
			});

			let result = data;
			if (dto.search?.trim()) {
				const q = dto.search.trim().toLowerCase();
				result = {
					...data,
					data: (data.data ?? []).filter((it) =>
						String(it.name ?? '').toLowerCase().includes(q),
					),
				};
			}

			await this.cacheService.set(cacheKey, result, { ttlSeconds: 300, tags: ['facebook:ads'] });

			return result;
		} catch (error) {
			// console.log(error);

			handleFacebookApiError(error);
		}
	}
}
