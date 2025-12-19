import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import {
  FacebookAd,
  FacebookResponse,
} from "src/domains/facebook-domain/facebook/types";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Lấy danh sách ads từ Facebook API cho workflow automation
 * Chỉ lấy ads có effective_status = ACTIVE
 * Phục vụ riêng cho WorkflowFacebookHandler
 */
@Injectable()
export class GetAdsForWorkflowUseCase {
  constructor(private readonly http: HttpService) {}

  async execute(params: {
    accessToken: string;
    providerChannelId: string;
    fields: string;
    limit?: number;
    after?: string;
    before?: string;
  }): Promise<FacebookResponse<FacebookAd>> {
    const {
      accessToken,
      providerChannelId,
      fields,
      limit = 50,
      after,
      before,
    } = params;

    if (!accessToken) {
      throw new BadRequestException("Missing Facebook access token");
    }
    if (!providerChannelId) {
      throw new BadRequestException("Missing providerChannelId");
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/${providerChannelId}/ads`;

    const requestParams: Record<string, string | number> = {
      access_token: accessToken,
      fields,
      limit,
      filtering: JSON.stringify([
        {
          field: "effective_status",
          operator: "IN",
          value: ["ACTIVE"],
        },
      ]),
    };

    if (after) requestParams.after = after;
    if (before) requestParams.before = before;

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookAd>
      >(url, {
        params: requestParams,
        headers: { "Cache-Control": "no-store" },
      });
      return data;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
