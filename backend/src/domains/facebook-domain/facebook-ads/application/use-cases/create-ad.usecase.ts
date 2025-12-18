import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookAdAccountsService } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.service";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { CreateFacebookAdDto } from "../dto/create-facebook-ad.dto";

/**
 * Use case: Tạo 1 Ad (thường để PAUSED) cho ad account
 */
@Injectable()
export class CreateAdUseCase {
  constructor(
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    userId: string,
    dto: CreateFacebookAdDto,
  ): Promise<{ id: string }> {
    const token =
      dto.accessToken ||
      (await this.fbAdAccountsService.getAccessTokenById(
        userId,
        dto.accountId,
        dto.adChannelId,
      ));
    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.providerAdChannelId}/ads`;

    // Body gửi lên Graph (JSON)
    const body: Record<string, any> = {
      ...dto.payload,
      access_token: token,
    };

    try {
      const { data } = await this.http.axiosRef.post(url, body, {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
        params: dto.validateOnly
          ? { execution_options: ["validate_only"] }
          : {},
      });

      await this.cacheService.deleteKeysByTag("facebook:ads");

      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}

