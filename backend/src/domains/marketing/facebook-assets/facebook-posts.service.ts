import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_PAGE_POSTS_FIELDS,
} from 'src/common/constants/facebook.constants';
import { buildCacheKey } from 'src/common/helper/build-cache-key.helper';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from '../../facebook-ad-accounts/facebook-ad-accounts.service';
import { FacebookPagePost } from '../../facebook/types/facebook-page-post.type';
import { ListFacebookPostsParams } from './dto/request.types';
import { TTL_DEFAULT } from 'src/common/constants/cache.constants';

function toFieldsParam(
  fields: string[] | string | undefined,
  fallback: string,
): string {
  if (Array.isArray(fields)) return fields.join(',');
  if (typeof fields === 'string') return fields;
  return fallback;
}

@Injectable()
export class FacebookPostsService {
  private readonly logger = new Logger(FacebookPostsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  // ===== Page Posts ==========================================================
  async getPagePosts(
    userId: number,
    paramsIn: ListFacebookPostsParams,
  ): Promise<FacebookResponse<FacebookPagePost>> {
    try {
      const token = await this.fbAdAccountsService.getAccessTokenById(
        userId,
        paramsIn.internalAccountId,
      );
      if (!token)
        throw new BadRequestException(
          'Missing Facebook access token for this user/account',
        );

      const source = paramsIn.source ?? 'promotable_posts';
      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.pageId}/${source}`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields, FACEBOOK_PAGE_POSTS_FIELDS),
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      const tokenHash = createHash('md5').update(token).digest('hex');
      const cacheKey = buildCacheKey('facebook:posts', {
        url,
        params,
        tokenHash,
        userId,
      });

      const cached =
        await this.cacheService.get<FacebookResponse<FacebookPagePost>>(
          cacheKey,
        );
      if (cached) return cached;

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookPagePost>
      >(url, {
        params,
        headers: { 'Cache-Control': 'no-store' },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: ['facebook:posts'],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
