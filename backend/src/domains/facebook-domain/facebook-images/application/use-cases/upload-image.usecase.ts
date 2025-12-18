import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { GetAccessTokenByIdUseCase } from "src/domains/facebook-domain/facebook-ad-accounts/application/use-cases/get-access-token-by-id.usecase";
import { FacebookUploadAssetDto } from "src/domains/facebook-domain/facebook/dto/facebook-upload-asset.dto";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

@Injectable()
export class UploadImageUseCase {
  private readonly logger = new Logger(UploadImageUseCase.name);

  constructor(
    private readonly http: HttpService,
    private readonly getAccessTokenByIdUseCase: GetAccessTokenByIdUseCase,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Upload image
   *
   * @param userId - User ID
   * @param p - Facebook upload asset DTO
   * @returns Upload response
   */
  async execute(userId: string, p: FacebookUploadAssetDto): Promise<any> {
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

      const token = await this.getAccessTokenByIdUseCase.execute(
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

