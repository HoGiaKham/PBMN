import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

@Injectable()
export class GetPageImagesUseCase {
  private readonly logger = new Logger(GetPageImagesUseCase.name);

  constructor(private readonly http: HttpService) {}

  /**
   * Get page images
   *
   * @param paramsIn - Parameters with accountId, accessToken, limit, after
   * @returns Page images response
   */
  async execute(paramsIn: {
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
}

