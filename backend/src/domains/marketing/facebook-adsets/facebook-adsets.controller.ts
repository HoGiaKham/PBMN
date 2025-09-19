import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "src/domains/facebook/types/facebook-response.type";
import { FacebookAdset } from "../../facebook/types/facebook-adset.type";
import { ListFacebookAdsetsDto } from "./dto/list-facebook-adset.dto";
import { FacebookAdsetsService } from "./facebook-adsets.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/adsets")
export class FacebookAdsetsController {
  constructor(private readonly fbAdsetsService: FacebookAdsetsService) {}

  /**
   * GET /facebook/adsets
   * Lấy danh sách ad set của tài khoản quảng cáo Facebook.
   * Query:
   * - accountId (bắt buộc)
   * - campaignId? / effective_status? / status? / limit? / after? / before? / search?
   */
  @Get()
  async getAdsets(
    @CurrentUserId() userId: number,
    @Query() query: ListFacebookAdsetsDto,
  ): Promise<FacebookResponse<FacebookAdset>> {
    return this.fbAdsetsService.getAdsets(userId, query);
  }
}
