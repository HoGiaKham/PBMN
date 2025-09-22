// infrastructure/facebook/facebook-ads.provider.ts
import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import {
  FacebookAd,
  FacebookResponse,
} from "src/domains/facebook-domain/facebook/types";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

export interface IFacebookAdsProvider {
  getAds(
    accessToken: string,
    providerChannelId: string,
    fields: string,
    limit?: number,
    after?: string,
    before?: string,
  ): Promise<FacebookResponse<FacebookAd>>;
}

@Injectable()
export class FacebookAdsProvider implements IFacebookAdsProvider {
  constructor(private readonly http: HttpService) {}

  async getAds(
    accessToken: string,
    providerChannelId: string,
    fields: string,
    limit = 50,
    after?: string,
    before?: string,
  ): Promise<FacebookResponse<FacebookAd>> {
    if (!accessToken) {
      throw new BadRequestException("Missing Facebook access token");
    }
    if (!providerChannelId) {
      throw new BadRequestException("Missing providerChannelId");
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${providerChannelId}/ads`;

    const params: Record<string, string | number> = {
      access_token: accessToken,
      fields,
      limit,
      // filtering: JSON.stringify([
      // 	{
      // 		field: "effective_status",
      // 		operator: "IN",
      // 		value: ["ACTIVE"],
      // 	},
      // ]),
    };
    if (after) params.after = after;
    if (before) params.before = before;

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAd>
      >(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
