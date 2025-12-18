import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { createHash } from "crypto";
import {
  FACEBOOK_ADCREATIVES_FIELDS,
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import {
  FacebookAdCreative,
  FacebookResponse,
} from "src/domains/facebook-domain/facebook/types";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { ListFacebookCreativesParams } from "./dto";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";

function toFieldsParam(
  fields: string[] | string | undefined,
  fallback: string,
): string {
  if (Array.isArray(fields)) return fields.join(",");
  if (typeof fields === "string") return fields;
  return fallback;
}

@Injectable()
export class FacebookAdCreativesService {
  private readonly logger = new Logger(FacebookAdCreativesService.name);

  constructor(
    private readonly notifyUserUseCase: NotifyUserUseCase,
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
  async getCreatives(
    userId: string,
    paramsIn: ListFacebookCreativesParams,
  ): Promise<FacebookResponse<FacebookAdCreative>> {
    try {
      const token = await this.fbAdAccountsService.getAccessTokenById(
        userId,
        paramsIn.internalAccountId,
      );
      if (!token)
        throw new BadRequestException(
          "Missing Facebook access token for this user/account",
        );

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.accountId}/adcreatives`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields, FACEBOOK_ADCREATIVES_FIELDS),
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      const tokenHash = createHash("md5").update(token).digest("hex");
      const cacheKey = buildCacheKey("facebook:creatives", {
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
        headers: { "Cache-Control": "no-store" },
      });

      await this.cacheService.set(cacheKey, data, {
        ttlSeconds: TTL_DEFAULT,
        tags: ["facebook:creatives"],
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
