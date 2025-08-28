import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { FacebookResponse } from "src/domains/facebook/types/facebook-response.type";
import { FacebookAdsService } from "./facebook-ads.service";
import { FacebookAd } from "../../facebook/types/facebook-ad.type";
import { ListFacebookAdsDto } from "./dto/list-facebook-ads.dto";
import { QuickAdsDto } from "./dto/quick-ads.dto";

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
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async getAds(
    @CurrentUserId() userId: number,
    @Query() query: ListFacebookAdsDto,
  ): Promise<FacebookResponse<FacebookAd>> {
    return this.fbAdsService.getAds(userId, query);
  }

  @Post("/create-quick-ads")
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async createQuickAds(
    @CurrentUserId() userId: number,
    @Body() dto: QuickAdsDto,
  ) {
    return this.fbAdsService.createQuickAds(userId, dto);
  }
}
