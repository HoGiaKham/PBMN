import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { createHash } from "crypto";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookUploadAssetDto } from "src/domains/facebook-domain/facebook/dto/facebook-upload-asset.dto";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_IMAGES_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookRequestDto } from "../facebook/dto";
import { FacebookAdImage } from "../facebook/types";

function toFieldsParam(
  fields: string[] | string | undefined,
  fallback: string,
): string {
  if (Array.isArray(fields)) return fields.join(",");
  if (typeof fields === "string") return fields;
  return fallback;
}

@Injectable()
export class FacebookImagesService {
  private readonly logger = new Logger(FacebookImagesService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  // ===== Images ==============================================================
  async getImages(
    userId: number,
    paramsIn: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookAdImage>> {
    try {
      let token: string | undefined = undefined;

      if (paramsIn.accessToken) {
        // Ưu tiên dùng accessToken truyền vào
        token = paramsIn.accessToken;
      } else {
        // Nếu không có accessToken thì bắt buộc phải có internalAccountId
        if (typeof paramsIn.internalAccountId !== "number") {
          throw new Error("Thiếu accessToken hoặc internalAccountId");
        }

        token = await this.fbAdAccountsService.getAccessTokenById(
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

  async getPageImages(paramsIn: {
    accountId: string;
    accessToken: string;
    limit?: number;
    after?: string;
  }): Promise<any> {
    try {
      if (!paramsIn.accessToken || !paramsIn.accountId) {
        throw new BadRequestException("Missing accountId or accessToken");
      }

      const url = `${FACEBOOK_GRAPH_API_URL}/me/photos`;
      const params = {
        access_token: paramsIn.accessToken,
        fields: "id,name,images,created_time",
        limit: paramsIn.limit ?? 25,
        after: paramsIn.after,
      };

      const { data } = await this.http.axiosRef.get(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      return data; // { data: [...], paging: {...} }
    } catch (error) {
      this.logger.error("getPageImages error", error);
      handleFacebookApiError(error);
    }
  }

  async uploadImage(userId: number, p: FacebookUploadAssetDto): Promise<any> {
    try {
      if (!/\.(jpe?g|png|gif|webp|bmp|tiff?)(\?|#|$)/i.test(p.url)) {
        throw new BadRequestException("URL must point to an image file");
      }

      if (!p.accountId || !p.providerAdChannelId) {
        throw new BadRequestException("Missing accountId/providerAdChannelId");
      }
      if (!p.url || !/^https?:\/\//i.test(p.url)) {
        throw new BadRequestException("Invalid url");
      }
      if (!/\.(jpe?g|png|gif|webp|bmp|tiff?)(\?|#|$)/i.test(p.url)) {
        throw new BadRequestException("URL must point to an image file");
      }

      const token = await this.fbAdAccountsService.getAccessTokenById(
        userId,
        p.accountId,
        p.adChannelId,
      );
      if (!token) {
        throw new BadRequestException(
          "Missing Facebook access token for this user/account",
        );
      }

      // tải ảnh từ p.url → buffer
      const imgRes = await this.http.axiosRef.get<ArrayBuffer>(p.url, {
        responseType: "arraybuffer",
      });
      const buffer = Buffer.from(imgRes.data);
      const base64 = buffer.toString("base64");

      // POST /{act}/adimages với bytes
      const endpoint = `${FACEBOOK_GRAPH_API_URL}/${p.providerAdChannelId}/adimages`;
      const { data } = await this.http.axiosRef.post(
        endpoint,
        {
          bytes: base64,
          access_token: token,
        },
        {
          headers: { "Content-Type": "application/json" },
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
        },
      );

      this.cacheService.deleteKeysByTag("facebook:images");

      return data; // { images: { ... } }
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
