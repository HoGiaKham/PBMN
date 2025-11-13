import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookAdCreativesService } from "./facebook-ad-creatives.service";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { ListFacebookCreativesParams } from "./dto";
import {
  FacebookAdCreative,
  FacebookResponse,
} from "src/domains/facebook-domain/facebook/types";

@UseGuards(JwtAuthGuard)
@Controller("facebook/creatives")
export class FacebookAdCreativesController {
  constructor(
    private readonly fbAdCreativeService: FacebookAdCreativesService,
  ) {}

  /**
   * GET /facebook/creatives
   * Lấy danh sách ad creatives của ad account (/{ad_account_id}/adcreatives)
   * Query:
   * - internalAccountId (number, bắt buộc)
   * - accountId (string, bắt buộc)
   * - fields? (string "a,b,c" hoặc string[])
   * - limit? / after? / before?
   */
  @Get()
  getCreatives(
    @CurrentUserId() userId: string,
    @Query() q: ListFacebookCreativesParams,
  ): Promise<FacebookResponse<FacebookAdCreative>> {
    return this.fbAdCreativeService.getCreatives(userId, q);
  }
}
