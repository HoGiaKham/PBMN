import { Controller, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FacebookAdCreativesService } from './facebook-ad-creatives.service';

@UseGuards(JwtAuthGuard)
@Controller('facebook/creatives')
export class FacebookAdCreativesController {
  constructor(
    private readonly fbAdCreativeService: FacebookAdCreativesService,
  ) {}

  /**
   * GET /facebook/adsets
   * Lấy danh sách ad set của tài khoản quảng cáo Facebook.
   * Query:
   * - accountId (bắt buộc)
   * - campaignId? / effective_status? / status? / limit? / after? / before? / search?
   */
}
