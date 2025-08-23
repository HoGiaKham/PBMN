import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FacebookCampaignsService } from './facebook-campaigns.service';
import { ListFacebookCampaignsDto } from './dto/list-facebook-campaign.dto';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { FacebookCampaign } from '../../facebook/types/facebook-campaign.type';
import { CreateFacebookCampaignDto } from './dto/create-facebook-campaign.dto';

@UseGuards(JwtAuthGuard)
@Controller('facebook/campaigns')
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
}
