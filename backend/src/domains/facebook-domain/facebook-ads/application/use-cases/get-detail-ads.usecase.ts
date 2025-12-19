import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import {
  FACEBOOK_ADS_FIELDS_DETAILED,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Lấy chi tiết nhiều ads theo danh sách IDs
 */
@Injectable()
export class GetDetailAdsUseCase {
  constructor(private readonly http: HttpService) {}

  async execute(
    accessToken: string,
    ids: string[],
  ): Promise<FacebookResponse<FacebookAd>> {
    if (!ids?.length) {
      throw new BadRequestException("Danh sách ads trống");
    }

    const url = `${FACEBOOK_GRAPH_API_URL}`;

    const params: Record<string, any> = {
      ids: ids.join(","),
      access_token: accessToken,
      fields: FACEBOOK_ADS_FIELDS_DETAILED,
    };

    try {
      const { data } = await this.http.axiosRef.get<Record<string, FacebookAd>>(
        url,
        {
          params,
          headers: { "Cache-Control": "no-store" },
        },
      );

      // Facebook trả về object có key = id, value = ad detail
      const result: FacebookResponse<FacebookAd> = {
        data: Object.values(data),
        paging: undefined,
      };

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
