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
import { FacebookCampaign } from "../facebook/types";
import { GetCampaignChildrenDto } from "./dto";
import { CreateFacebookCampaignDto } from "./dto/create-facebook-campaign.dto";
import { ListFacebookCampaignsDto } from "./dto/list-facebook-campaign.dto";
import { FacebookCampaignsService } from "./facebook-campaigns.service";
import {
  FacebookRequestDto,
  UpdateFacebookCampaignStatusDto,
} from "../facebook/dto";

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
  async getCampaigns(
    @CurrentUserId() userId: number,
    @Query() query: ListFacebookCampaignsDto,
  ): Promise<FacebookResponse<FacebookCampaign>> {
    return this.fbCampaignsService.getCampaigns(userId, query);
  }

  /**
   * GET /facebook/campaign/:campaignId
   * Lấy chi tiết 1 campaign
   * Query params:
   * - internalAccountId (bắt buộc)
   * - fields (optional)
   */
  @Get(":campaignId")
  async getCampaignDetail(
    @CurrentUserId() userId: number,
    @Param("campaignId") campaignId: string,
    @Query() query: FacebookRequestDto,
  ): Promise<FacebookCampaign> {
    return this.fbCampaignsService.getCampaignDetail(userId, campaignId, query);
  }

  @Post()
  async createCampaign(
    @CurrentUserId() userId: number,
    @Body() dto: CreateFacebookCampaignDto,
  ): Promise<{ id: string }> {
    return this.fbCampaignsService.createCampaign(userId, dto);
  }

  @Put(":campaignId/status")
  async updateStatus(
    @CurrentUserId() userId: number,
    @Param("campaignId") campaignId: string,
    @Body() dto: UpdateFacebookCampaignStatusDto,
  ): Promise<{ success: boolean }> {
    return this.fbCampaignsService.updateCampaignStatus(userId, {
      ...dto,
      requestId: campaignId,
    });
  }

  @Get(":campaignId/children")
  async getChildren(
    @CurrentUserId() userId: number,
    @Param("campaignId") campaignId: string,
    @Query() query: GetCampaignChildrenDto,
  ) {
    query.campaignId = campaignId;
    return this.fbCampaignsService.getChildren(userId, query);
  }
}
