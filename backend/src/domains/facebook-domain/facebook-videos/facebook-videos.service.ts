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
import { Readable } from "stream";
import FormData from "form-data";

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

      const fileResp = await this.http.axiosRef.get<ArrayBuffer>(p.url, {
        responseType: "arraybuffer",
        timeout: 5 * 60 * 1000,
      });

      const buffer = Buffer.from(fileResp.data);
      const fileSize = buffer.length;
      this.logger.debug(`Downloaded video size=${fileSize} bytes`);

      const endpoint = `${FACEBOOK_GRAPH_VIDEO_API_URL}/${p.providerAdChannelId}/advideos`;

      // ===== 1. Start phase
      this.logger.debug(`Calling START phase, fileSize=${fileSize}`);
      const { data: startData } = await this.http.axiosRef.post(
        endpoint,
        null,
        {
          params: {
            upload_phase: "start",
            access_token: token,
            file_size: fileSize,
          },
        },
      );

      let startOffset = parseInt(startData.start_offset, 10);
      let endOffset = parseInt(startData.end_offset, 10);
      const sessionId = startData.upload_session_id;
      const videoId = startData.video_id;

      this.logger.debug(
        `Start OK: videoId=${videoId}, sessionId=${sessionId}, start=${startOffset}, end=${endOffset}`,
      );

      // ===== 2. Transfer phase
      while (startOffset < fileSize) {
        const chunk = buffer.subarray(startOffset, endOffset);
        const stream = Readable.from(chunk);
        this.logger.debug(
          `Uploading chunk: start=${startOffset}, end=${endOffset}, size=${chunk.length}, progress=${(
            (endOffset / fileSize) *
            100
          ).toFixed(2)}%`,
        );

        let success = false;
        let tries = 0;
        while (!success && tries < 3) {
          try {
            const form = new FormData();
            form.append("video_file_chunk", stream, {
              filename: "chunk.mp4",
              contentType: "application/octet-stream",
            });

            const { data: transferData } = await this.http.axiosRef.post(
              endpoint,
              form,
              {
                params: {
                  upload_phase: "transfer",
                  access_token: token,
                  start_offset: startOffset,
                  upload_session_id: sessionId,
                },
                headers: {
                  ...form.getHeaders(),
                },
                maxBodyLength: Infinity,
                maxContentLength: Infinity,
                timeout: 2 * 60 * 1000,
              },
            );

            this.logger.debug(
              `Chunk OK: new start=${transferData.start_offset}, new end=${transferData.end_offset}`,
            );
            startOffset = parseInt(transferData.start_offset, 10);
            endOffset = parseInt(transferData.end_offset, 10);
            success = true;
          } catch (err) {
            tries++;
            this.logger.error(
              `Chunk failed (offset=${startOffset}, try=${tries}): ${err?.message}`,
            );
            if (tries >= 3)
              throw new BadRequestException(
                "Chunk upload failed after 3 tries",
              );
            await new Promise((res) => setTimeout(res, 2000 * tries));
          }
        }
      }

      // ===== 3. Finish phase
      this.logger.debug(`Calling FINISH phase for sessionId=${sessionId}`);
      const { data: finishData } = await this.http.axiosRef.post(
        endpoint,
        new URLSearchParams({
          upload_phase: "finish",
          access_token: token,
          upload_session_id: sessionId,
          title: p.title ?? "",
          description: p.description ?? "",
        }),
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          timeout: 2 * 60 * 1000,
        },
      );

      this.logger.debug(`Finish phase response: ${JSON.stringify(finishData)}`);

      // ===== 4. Poll trạng thái video
      this.logger.debug(`Waiting for video ready: videoId=${videoId}`);
      const videoInfo = await this.waitForVideoReady(videoId, token);
      this.logger.debug(`Video ready: ${JSON.stringify(videoInfo)}`);

      this.cacheService.deleteKeysByTag("facebook:videos");

      return videoInfo;
    } catch (error) {
      this.logger.error(`Upload video error: ${error?.message}`, error?.stack);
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
