import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { ListFacebookAdsDto } from "../../application/dto/list-facebook-ads.dto";
import { QuickAdsDto } from "../../application/dto/quick-ads.dto";
import { FacebookAd } from "../../../facebook/types";
import { UpdateFacebookCampaignStatusDto } from "../../../facebook/dto";
import { GetAdsUseCase } from "../../application/use-cases/get-ads.usecase";
import { CreateQuickAdsUseCase } from "../../application/use-cases/create-quick-ads.usecase";
import { UpdateAdStatusUseCase } from "../../application/use-cases/update-ad-status.usecase";

@UseGuards(JwtAuthGuard)
@Controller("facebook/ads")
export class FacebookAdsController {
  constructor(
    private readonly getAdsUseCase: GetAdsUseCase,
    private readonly createQuickAdsUseCase: CreateQuickAdsUseCase,
    private readonly updateAdStatusUseCase: UpdateAdStatusUseCase,
  ) {}

  /**
   * GET /facebook/ads
   * Lấy danh sách quảng cáo (Ads) của tài khoản quảng cáo Facebook.
   * Query:
   * - accountId (bắt buộc)
   * - adsetId? / campaignId? / effective_status? / status? / limit? / after? / before? / search?
   */
  @Get()
  async getAds(
    @CurrentUserId() userId: string,
    @Query() query: ListFacebookAdsDto,
  ): Promise<FacebookResponse<FacebookAd>> {
    return this.getAdsUseCase.execute(userId, query);
  }

  @Post("/create-quick-ads")
  async createQuickAds(
    @CurrentUserId() userId: string,
    @Body() dto: QuickAdsDto,
  ) {
    return this.createQuickAdsUseCase.execute(userId, dto);
  }

  @Put(":adId/status")
  async updateStatus(
    @CurrentUserId() userId: string,
    @Param("adId") adId: string,
    @Body() dto: UpdateFacebookCampaignStatusDto,
  ): Promise<{ success: boolean }> {
    return this.updateAdStatusUseCase.execute(userId, {
      ...dto,
      requestId: adId,
    });
  }
}
