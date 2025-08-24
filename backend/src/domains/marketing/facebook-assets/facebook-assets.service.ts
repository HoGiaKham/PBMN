import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import {
  FACEBOOK_ADCREATIVES_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_IMAGES_FIELDS,
  FACEBOOK_PAGE_POSTS_FIELDS,
  FACEBOOK_VIDEOS_FIELDS,
} from 'src/common/constants/facebook.constants';
import { buildCacheKey } from 'src/common/helper/build-cache-key.helper';
import { handleFacebookApiError } from 'src/common/helper/handle-facebook-api-error';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { CacheService } from 'src/infrastructure/cache/cache.service';
import { FacebookAdAccountsService } from '../../facebook-ad-accounts/facebook-ad-accounts.service';
import { FacebookAdCreative } from '../../facebook/types/facebook-ad-creative.type';
import { FacebookAdImage } from '../../facebook/types/facebook-image.type';
import { FacebookPagePost } from '../../facebook/types/facebook-page-post.type';
import { FacebookVideo } from '../../facebook/types/facebook-video.type';
import {
  ListFacebookCreativesParams,
  ListFacebookImagesParams,
  ListFacebookPostsParams,
  ListFacebookVideosParams,
} from './dto/request.types';
import { UploadAssetParams } from './dto/upload-asset-param.type';

function toFieldsParam(
  fields: string[] | string | undefined,
  fallback: string,
): string {
  if (Array.isArray(fields)) return fields.join(',');
  if (typeof fields === 'string') return fields;
  return fallback;
}

@Injectable()
export class FacebookAssetsService {
  private readonly logger = new Logger(FacebookAssetsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  // ===== Videos ==============================================================
  async getVideos(
    userId: number,
    paramsIn: ListFacebookVideosParams,
  ): Promise<FacebookResponse<FacebookVideo>> {
    try {
      const token = await this.fbAdAccountsService.getAccessTokenById(
        userId,
        paramsIn.internalAccountId,
      );
      if (!token)
        throw new BadRequestException(
          'Missing Facebook access token for this user/account',
        );

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.accountId}/advideos`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields, FACEBOOK_VIDEOS_FIELDS),
        limit: FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      const tokenHash = createHash('md5').update(token).digest('hex');
      const cacheKey = buildCacheKey('facebook:videos', {
        url,
        params,
        tokenHash,
        userId,
      });

      const cached =
        await this.cacheService.get<FacebookResponse<FacebookVideo>>(cacheKey);
      // if (cached) return cached;

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookVideo>
      >(url, {
        params,
        headers: { 'Cache-Control': 'no-store' },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: 300,
        tags: ['facebook:videos'],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  // ===== Images ==============================================================
  async getImages(
    userId: number,
    paramsIn: ListFacebookImagesParams,
  ): Promise<FacebookResponse<FacebookAdImage>> {
    try {
      const token = await this.fbAdAccountsService.getAccessTokenById(
        userId,
        paramsIn.internalAccountId,
      );
      if (!token)
        throw new BadRequestException(
          'Missing Facebook access token for this user/account',
        );

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.accountId}/adimages`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields, FACEBOOK_IMAGES_FIELDS),
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      const tokenHash = createHash('md5').update(token).digest('hex');
      const cacheKey = buildCacheKey('facebook:images', {
        url,
        params,
        tokenHash,
        userId,
      });

      const cached =
        await this.cacheService.get<FacebookResponse<FacebookAdImage>>(
          cacheKey,
        );
      if (cached) return cached;

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAdImage>
      >(url, {
        params,
        headers: { 'Cache-Control': 'no-store' },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: 300,
        tags: ['facebook:images'],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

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
        ttlSeconds: 300,
        tags: ['facebook:posts'],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  // ===== Ad Creatives ========================================================
  async getCreatives(
    userId: number,
    paramsIn: ListFacebookCreativesParams,
  ): Promise<FacebookResponse<FacebookAdCreative>> {
    try {
      const token = await this.fbAdAccountsService.getAccessTokenById(
        userId,
        paramsIn.internalAccountId,
      );
      if (!token)
        throw new BadRequestException(
          'Missing Facebook access token for this user/account',
        );

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.accountId}/adcreatives`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields, FACEBOOK_ADCREATIVES_FIELDS),
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      const tokenHash = createHash('md5').update(token).digest('hex');
      const cacheKey = buildCacheKey('facebook:creatives', {
        url,
        params,
        tokenHash,
        userId,
      });

      const cached =
        await this.cacheService.get<FacebookResponse<FacebookAdCreative>>(
          cacheKey,
        );
      if (cached) return cached;

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAdCreative>
      >(url, {
        params,
        headers: { 'Cache-Control': 'no-store' },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: 300,
        tags: ['facebook:creatives'],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  private graphVideoUrl(): string {
    return FACEBOOK_GRAPH_API_URL.replace(
      'graph.facebook.com',
      'graph-video.facebook.com',
    );
  }

  async uploadAsset(userId: number, p: UploadAssetParams): Promise<any> {
    try {
      if (!p.internalAccountId || !p.accountId) {
        throw new BadRequestException('Missing internalAccountId/accountId');
      }
      if (!p.url || !/^https?:\/\//i.test(p.url)) {
        throw new BadRequestException('Invalid url');
      }

      const token = await this.fbAdAccountsService.getAccessTokenById(
        userId,
        p.internalAccountId,
      );
      if (!token)
        throw new BadRequestException(
          'Missing Facebook access token for this user/account',
        );

      // đoán loại nếu không truyền kind
      const inferredKind: 'image' | 'video' =
        p.kind ??
        (/\.(mp4|mov|m4v|avi|wmv|mkv)(\?|#|$)/i.test(p.url)
          ? 'video'
          : 'image');

      if (inferredKind === 'image') {
        // POST /{act}/adimages?url={p.url}
        const endpoint = `${FACEBOOK_GRAPH_API_URL}/${p.accountId}/adimages`;
        const { data } = await this.http.axiosRef.post(endpoint, null, {
          params: { access_token: token, url: p.url },
          headers: { 'Cache-Control': 'no-store' },
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
        });
        this.cacheService.deleteKeysByTag('facebook:images');
        return data; // Facebook trả dạng { images: { ... } }
      } else {
        // POST graph-video.../{act}/advideos?file_url={p.url}
        const endpoint = `${this.graphVideoUrl()}/${p.accountId}/advideos`;
        const { data } = await this.http.axiosRef.post(endpoint, null, {
          params: {
            access_token: token,
            file_url: p.url,
            title: p.title,
            description: p.description,
          },
          headers: { 'Cache-Control': 'no-store' },
          timeout: 10 * 60 * 1000,
        });
        this.cacheService.deleteKeysByTag('facebook:videos');
        return data; // Facebook trả { id: "..." }
      }
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
