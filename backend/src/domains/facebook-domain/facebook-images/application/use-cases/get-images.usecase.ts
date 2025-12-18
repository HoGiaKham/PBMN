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
  FACEBOOK_IMAGES_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { FacebookRequestDto } from "../../../facebook/dto";
import { FacebookAdImage } from "../../../facebook/types";

function toFieldsParam(
  fields: string[] | string | undefined,
  fallback: string,
): string {
  if (Array.isArray(fields)) return fields.join(",");
  if (typeof fields === "string") return fields;
  return fallback;
}

@Injectable()
export class GetImagesUseCase {
  private readonly logger = new Logger(GetImagesUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly getAccessTokenByIdUseCase: GetAccessTokenByIdUseCase,
  ) {}

  /**
   * Get images
   *
   * @param userId - User ID
   * @param paramsIn - Facebook request parameters
   * @returns FacebookResponse<FacebookAdImage>
   */
  async execute(
    userId: string,
    paramsIn: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookAdImage>> {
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

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.accountId}/adimages`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields ?? [], FACEBOOK_IMAGES_FIELDS),
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      const tokenHash = createHash("md5").update(token).digest("hex");
      const cacheKey = buildCacheKey("facebook:images", {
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
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: ["facebook:images"],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}

