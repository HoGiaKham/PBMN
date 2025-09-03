import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { FACEBOOK_GRAPH_API_URL } from "src/common/constants/facebook.constants";
import { FacebookAdAccountsService } from "src/domains/facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookLocation } from "src/domains/facebook/types";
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
  ): Promise<FacebookLocation[]> {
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
      location_types: JSON.stringify(dto.location_types), // ví dụ ["city"]
      country_code: dto.country_code,
      limit: dto.limit ?? 25,
    };

    try {
      const { data } = await this.http.axiosRef.get<{
        data: FacebookLocation[];
      }>(url, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      return data.data ?? [];
    } catch (error) {
      handleFacebookApiError(error);
    }
  }
}
