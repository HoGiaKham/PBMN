import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import {
  FacebookRequestDto,
  UpdateFacebookCampaignStatusDto,
} from "../facebook/dto";
import { FacebookAdset } from "../facebook/types";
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
    @CurrentUserId() userId: string,
    @Query() query: ListFacebookAdsetsDto,
  ): Promise<FacebookResponse<FacebookAdset>> {
    return this.fbAdsetsService.getAdsets(userId, query);
  }

  /**
   * GET /facebook/adsets/:adsetId
   * Lấy chi tiết 1 adset
   */
  @Get(":adsetId")
  async getAdsetDetail(
    @CurrentUserId() userId: string,
    @Param("adsetId") adsetId: string,
    @Query() query: FacebookRequestDto,
  ): Promise<FacebookAdset> {
    return this.fbAdsetsService.getAdsetDetail(userId, adsetId, query);
  }

  @Put(":adsetId/status")
  async updateStatus(
    @CurrentUserId() userId: string,
    @Param("adsetId") adsetId: string,
    @Body() dto: UpdateFacebookCampaignStatusDto,
  ): Promise<{ success: boolean }> {
    return this.fbAdsetsService.updateAdsetStatus(userId, {
      ...dto,
      requestId: adsetId,
    });
  }
}
