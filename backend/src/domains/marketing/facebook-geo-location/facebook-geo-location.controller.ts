import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { FacebookGeoLocationService } from "./facebook-geo-location.service";
import { SearchFacebookLocationDto } from "./dto/search-facebook-location.dto";

@UseGuards(JwtAuthGuard)
@Controller("facebook/geo-locations")
export class FacebookGeoLocationController {
  constructor(private readonly service: FacebookGeoLocationService) {}

  /**
   * Search location (city/region/country/zip) qua Facebook Graph API.
   *
   * Example:
   * GET /facebook/geo-locations/search?query=Hanoi&location_types=city&country_code=VN
   */
  @Get("search")
  async search(
    @CurrentUserId() userId: number,
    @Query() dto: SearchFacebookLocationDto,
  ) {
    return this.service.searchLocations(userId, dto);
  }
}
