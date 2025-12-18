import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { GetAccessTokenForUserChannelUseCase } from "src/domains/channels/application/use-cases/get-access-token-for-user-channel.usecase";
import { CacheService } from "src/infrastructure/cache/cache.service";
import {
  FACEBOOK_POSTS_QUERY,
  TTL_DEFAULT,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_PAGE_POSTS_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { FacebookPagePost } from "../../../facebook/types";
import { FacebookRequestDto } from "../../../facebook/dto";

@Injectable()
export class GetPagePostDetailUseCase {
  private readonly logger = new Logger(GetPagePostDetailUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly getAccessTokenForUserChannelUseCase: GetAccessTokenForUserChannelUseCase,
  ) {}

  /**
   * Get page post detail
   *
   * @param userId - User ID
   * @param postId - Post ID
   * @param paramsIn - Facebook request parameters
   * @returns FacebookPagePost | null
   */
  async execute(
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

      const token = await this.getAccessTokenForUserChannelUseCase.execute(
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
    }
  }
}

