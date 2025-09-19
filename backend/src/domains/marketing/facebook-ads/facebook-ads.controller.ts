import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "src/domains/facebook/types/facebook-response.type";
import { FacebookAd } from "../../facebook/types/facebook-ad.type";
import { ListFacebookAdsDto } from "./dto/list-facebook-ads.dto";
import { QuickAdsDto } from "./dto/quick-ads.dto";
import { FacebookAdsService } from "./facebook-ads.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/ads")
export class FacebookAdsController {
  constructor(private readonly fbAdsService: FacebookAdsService) {}

  /**
   * GET /facebook/ads
   * Lấy danh sách quảng cáo (Ads) của tài khoản quảng cáo Facebook.
   * Query:
   * - accountId (bắt buộc)
   * - adsetId? / campaignId? / effective_status? / status? / limit? / after? / before? / search?
   */
  @Get()
  async getAds(
    @CurrentUserId() userId: number,
    @Query() query: ListFacebookAdsDto,
  ): Promise<FacebookResponse<FacebookAd>> {
    return this.fbAdsService.getAds(userId, query);
  }

  @Post("/create-quick-ads")
  async createQuickAds(
    @CurrentUserId() userId: number,
    @Body() dto: QuickAdsDto,
  ) {
    return this.fbAdsService.createQuickAds(userId, dto);
  }
}
