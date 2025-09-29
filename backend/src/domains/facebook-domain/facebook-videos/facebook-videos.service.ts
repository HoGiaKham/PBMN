import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { createHash } from "crypto";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_GRAPH_VIDEO_API_URL,
  FACEBOOK_VIDEOS_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookRequestDto, FacebookUploadAssetDto } from "../facebook/dto";
import { FacebookVideo } from "../facebook/types";

function toFieldsParam(
  fields: string[] | string | undefined,
  fallback: string,
): string {
  if (Array.isArray(fields)) return fields.join(",");
  if (typeof fields === "string") return fields;
  return fallback;
}

@Injectable()
export class FacebookVideosService {
  private readonly logger = new Logger(FacebookVideosService.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  // ===== Videos ==============================================================
  async getVideos(
    userId: number,
    paramsIn: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookVideo>> {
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

      const url = `${FACEBOOK_GRAPH_API_URL}/${paramsIn.accountId}/advideos`;
      const params = {
        access_token: token,
        fields: toFieldsParam(paramsIn.fields ?? [], FACEBOOK_VIDEOS_FIELDS),
        limit: paramsIn.limit ?? FACEBOOK_DEFAULT_LIMIT,
        after: paramsIn.after,
        before: paramsIn.before,
      };

      console.log(url);
      console.debug(params, { depth: null });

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

  async uploadVideo(
    userId: number,
    p: FacebookUploadAssetDto,
  ): Promise<{ id: string; status: string; picture: string }> {
    try {
      if (!/\.(mp4|mov|m4v|avi|wmv|mkv)(\?|#|$)/i.test(p.url)) {
        throw new BadRequestException("URL must point to a video file");
      }

      if (!p.accountId || !p.providerAdChannelId) {
        throw new BadRequestException("Missing accountId/providerAdChannelId");
      }
      if (!p.url || !/^https?:\/\//i.test(p.url)) {
        throw new BadRequestException("Invalid url");
      }
      if (!/\.(mp4|mov|m4v|avi|wmv|mkv)(\?|#|$)/i.test(p.url)) {
        throw new BadRequestException(
          "Invalid video URL, must be a video file",
        );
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

      // POST /{act}/advideos?file_url={p.url}
      const endpoint = `${FACEBOOK_GRAPH_VIDEO_API_URL}/${p.providerAdChannelId}/advideos`;

      const { data } = await this.http.axiosRef.post(endpoint, null, {
        params: {
          access_token: token,
          file_url: p.url,
          title: p.title,
          description: p.description,
        },
        headers: { "Cache-Control": "no-store" },
        timeout: 10 * 60 * 1000, // tối đa 10 phút
      });

      console.debug(data);

      // Chờ xử lý xong (ready hoặc error)
      const videoInfo = await this.waitForVideoReady(data.id, token);

      this.cacheService.deleteKeysByTag("facebook:videos");

      return videoInfo; // trả về đầy đủ status video
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async waitForVideoReady(
    videoId: string,
    token: string,
    timeoutMs = 2 * 60 * 1000,
  ): Promise<{ id: string; status: string; picture: string }> {
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      try {
        const res = await this.http.axiosRef.get(
          `${FACEBOOK_GRAPH_API_URL}/${videoId}`,
          {
            params: {
              fields: "id,status,picture",
              access_token: token,
            },
            headers: { "Cache-Control": "no-store" },
          },
        );

        console.log(res.data);

        const status = res.data?.status;
        const videoStatus = status?.video_status;

        // ✅ xong (ready hoặc error)
        if (videoStatus && videoStatus !== "processing") {
          return res.data;
        }

        // tiếp tục chờ
        await new Promise((r) => setTimeout(r, 5000));
      } catch (error) {
        console.log(error);
        await new Promise((r) => setTimeout(r, 5000));
      }
    }

    throw new Error(
      `Video ${videoId} processing timeout after ${timeoutMs / 1000}s`,
    );
  }
}
