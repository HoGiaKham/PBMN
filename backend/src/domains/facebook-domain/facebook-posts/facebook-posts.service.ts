import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { ChannelsService } from "src/domains/channels/channels.service";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { ListFacebookPostsDto } from "src/domains/facebook-domain/facebook/types/request.types";
import { CacheService } from "src/infrastructure/cache/cache.service";
import {
  FACEBOOK_POSTS_QUERY,
  TTL_DEFAULT,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_PAGE_POSTS_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { FacebookPagePost } from "../facebook/types";
import { FacebookRequestDto } from "../facebook/dto";

@Injectable()
export class FacebookPostsService {
  private readonly logger = new Logger(FacebookPostsService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly channelsService: ChannelsService,
  ) {}

  // ===== Page Posts ==========================================================
  async getPagePosts(
    userId: string,
    paramsIn: ListFacebookPostsDto,
  ): Promise<FacebookResponse<FacebookPagePost>> {
    try {
      if (!paramsIn.internalChannelId) {
        throw new BadRequestException(
          "Missing Facebook access token for this account id",
        );
      }

      const token = await this.channelsService.getAccessTokenForUserChannel(
        userId,
        paramsIn.internalChannelId,
      );

      if (!token)
        throw new BadRequestException(
          "Missing Facebook access token for this user/account",
        );

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.pageId}/posts`;

      const params: Record<string, any> = {
        access_token: token,
        fields: paramsIn.fields ?? FACEBOOK_PAGE_POSTS_FIELDS,
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      // ✅ Nếu có search → thêm filtering
      // if (paramsIn.search) {
      //   const quickFilters = [
      //     {
      //       field: "id",
      //       operator: "IN",
      //       value: [paramsIn.search], // phải là array
      //     },
      //   ];

      //   params.filtering = JSON.stringify(quickFilters);
      // }

      const cacheKey = buildCacheKey(`${FACEBOOK_POSTS_QUERY}:${userId}`, {
        url,
        params,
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
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: [FACEBOOK_POSTS_QUERY],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async getPagePostDetail(
    userId: string,
    postId: string,
    paramsIn: FacebookRequestDto,
  ): Promise<FacebookPagePost | null> {
    try {
      if (!paramsIn.internalChannelId) {
        throw new BadRequestException(
          "Missing Facebook access token for this account id",
        );
      }

      const token = await this.channelsService.getAccessTokenForUserChannel(
        userId,
        paramsIn.internalChannelId,
      );

      if (!token) {
        throw new BadRequestException(
          "Missing Facebook access token for this user/account",
        );
      }

      const url = `${FACEBOOK_GRAPH_API_URL}/${postId}`;

      const params: Record<string, any> = {
        access_token: token,
        fields: paramsIn.fields ?? FACEBOOK_PAGE_POSTS_FIELDS,
      };

      const cacheKey = buildCacheKey(
        `${FACEBOOK_POSTS_QUERY}:detail:${userId}`,
        {
          url,
          params,
          userId,
          postId,
        },
      );

      const cached = await this.cacheService.get<FacebookPagePost>(cacheKey);
      if (cached) return cached;

      const { data } = await this.http.axiosRef.get<FacebookPagePost>(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: [FACEBOOK_POSTS_QUERY, `${FACEBOOK_POSTS_QUERY}:detail`],
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
      return null;
    }
  }
}
