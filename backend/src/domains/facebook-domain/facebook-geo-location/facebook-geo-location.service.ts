import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { FacebookAdAccountsService } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.service";
import {
  FacebookLocation,
  FacebookResponse,
} from "src/domains/facebook-domain/facebook/types";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { SearchFacebookLocationDto } from "./dto/search-facebook-location.dto";

@Injectable()
export class FacebookGeoLocationService {
  private readonly logger = new Logger(FacebookGeoLocationService.name);

  constructor(
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
  ) {}

  /**
   * Search location (city/region/country) qua Graph API
   *
   * GET /search?type=adgeolocation&q={query}&location_types=["city"]&country_code=VN
   */
  async searchLocations(
    userId: number,
    dto: SearchFacebookLocationDto,
  ): Promise<FacebookResponse<FacebookLocation>> {
    const token = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
    );

    if (!token) {
      throw new BadRequestException(
        "Missing Facebook access token for this user/account",
      );
    }

    const url = `${FACEBOOK_GRAPH_API_URL}/search`;

    const params: Record<string, any> = {
      access_token: token,
      type: "adgeolocation",
      q: dto.query,
      location_types:
        typeof dto.location_types === "string"
          ? dto.location_types
          : JSON.stringify(dto.location_types),
      country_code: dto.country_code,
      limit: dto.limit ?? 25,
    };

    try {
      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookLocation>
      >(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      const result: FacebookResponse<FacebookLocation> = {
        data: data.data.filter((item) => item.type !== "subcity"),
        paging: data.paging,
      };

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
