import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { createHash } from "crypto";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { GetAccessTokenByIdUseCase } from "src/domains/facebook-domain/facebook-ad-accounts/application/use-cases/get-access-token-by-id.usecase";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_VIDEOS_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { FacebookRequestDto } from "../../../facebook/dto";
import { FacebookVideo } from "../../../facebook/types";

function toFieldsParam(
  fields: string[] | string | undefined,
  fallback: string,
): string {
  if (Array.isArray(fields)) return fields.join(",");
  if (typeof fields === "string") return fields;
  return fallback;
}

@Injectable()
export class GetVideosUseCase {
  private readonly logger = new Logger(GetVideosUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly getAccessTokenByIdUseCase: GetAccessTokenByIdUseCase,
  ) {}

  /**
   * Get videos
   *
   * @param userId - User ID
   * @param paramsIn - Facebook request parameters
   * @returns FacebookResponse<FacebookVideo>
   */
  async execute(
    userId: string,
    paramsIn: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookVideo>> {
    try {
      let token: string | undefined = undefined;

      if (paramsIn.accessToken) {
        // Ưu tiên dùng accessToken truyền vào
        token = paramsIn.accessToken;
      } else {
        // Nếu không có accessToken thì bắt buộc phải có internalAccountId
        if (!paramsIn.internalAccountId) {
          throw new Error("Thiếu accessToken hoặc internalAccountId");
        }

        token = await this.getAccessTokenByIdUseCase.execute(
          userId,
          paramsIn.internalAccountId,
          paramsIn.internalAdChannelId ?? undefined,
        );
      }

      if (!token)
        throw new BadRequestException(
          "Missing Facebook access token for this user/account",
        );

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.accountId}/advideos`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields ?? [], FACEBOOK_VIDEOS_FIELDS),
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      const tokenHash = createHash("md5").update(token).digest("hex");
      const cacheKey = buildCacheKey("facebook:videos", {
        url,
        params,
        tokenHash,
        userId,
      });

      const cached =
        await this.cacheService.get<FacebookResponse<FacebookVideo>>(cacheKey);
      if (cached) return cached;

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookVideo>
      >(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: ["facebook:videos"],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}

