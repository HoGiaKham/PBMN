import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookAdAccountsService } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.service";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { UpdateFacebookCampaignStatusDto } from "../../../facebook/dto";

/**
 * Use case: Update status của một Ad
 */
@Injectable()
export class UpdateAdStatusUseCase {
  constructor(
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    userId: string,
    dto: UpdateFacebookCampaignStatusDto,
  ): Promise<HttpResult> {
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

    const url = `${FACEBOOK_GRAPH_API_URL}/${dto.requestId}`;

    const body: Record<string, any> = {
      status: dto.status,
      access_token: token,
    };

    try {
      const { data } = await this.http.axiosRef.post(url, body, {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      });

      // clear cache
      await this.cacheService.deleteKeysByTag("facebook:ads");

      return { success: true, ...data };
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}

