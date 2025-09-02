import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "src/domains/facebook/types/facebook-response.type";
import { FacebookCampaign } from "../../facebook/types/facebook-campaign.type";
import { GetCampaignChildrenDto } from "./dto";
import { CreateFacebookCampaignDto } from "./dto/create-facebook-campaign.dto";
import { ListFacebookCampaignsDto } from "./dto/list-facebook-campaign.dto";
import { FacebookCampaignsService } from "./facebook-campaigns.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/campaigns")
export class FacebookCampaignsController {
  constructor(private readonly fbCampaignsService: FacebookCampaignsService) {}

  /**
   * GET /facebook/campaigns
   * Lấy danh sách campaign của tài khoản quảng cáo Facebook
   * Query params:
   * - accountId (bắt buộc)
   * - status / effective_status / objective / limit / after / before / search
   */
  @Get()
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async getCampaigns(
    @CurrentUserId() userId: number,
    @Query() query: ListFacebookCampaignsDto,
  ): Promise<FacebookResponse<FacebookCampaign>> {
    return this.fbCampaignsService.getCampaigns(userId, query);
  }

  @Post()
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async createCampaign(
    @CurrentUserId() userId: number,
    @Body() dto: CreateFacebookCampaignDto,
  ): Promise<{ id: string }> {
    return this.fbCampaignsService.createCampaign(userId, dto);
  }

  @Get(":campaignId/children")
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async getChildren(
    @CurrentUserId() userId: number,
    @Param("campaignId") campaignId: string,
    @Query() query: GetCampaignChildrenDto,
  ) {
    console.log("123", query);
    query.campaignId = campaignId;

    return this.fbCampaignsService.getChildren(userId, query);
  }
}
