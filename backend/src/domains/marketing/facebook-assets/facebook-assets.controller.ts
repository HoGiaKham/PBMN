import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FacebookAssetsService } from './facebook-assets.service';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { FacebookVideo } from 'src/domains/facebook/types/facebook-video.type';
import { FacebookAdImage } from 'src/domains/facebook/types/facebook-image.type';
import { FacebookPagePost } from 'src/domains/facebook/types/facebook-page-post.type';
import { FacebookAdCreative } from 'src/domains/facebook/types/facebook-ad-creative.type';
import { ListFacebookCreativesParams, ListFacebookImagesParams, ListFacebookPostsParams, ListFacebookVideosParams } from './dto/request.types';

@UseGuards(JwtAuthGuard)
@Controller('facebook/assets')
export class FacebookAssetsController {
  constructor(private readonly assetsService: FacebookAssetsService) { }

  /**
   * GET /facebook/assets/videos
   * Lấy danh sách videos đã upload vào ad account (/{ad_account_id}/advideos)
   * Query:
   * - internalAccountId (number, bắt buộc)
   * - accountId (string, bắt buộc)  — ví dụ: act_123...
   * - fields? (string "a,b,c" hoặc string[])
   * - limit? / after? / before?
   */
  @Get('videos')
  getVideos(@Req() req: any, @Query() q: ListFacebookVideosParams): Promise<FacebookResponse<FacebookVideo>> {
    const userId = req.user?.id ?? req.user?.userId;
    return this.assetsService.getVideos(userId, q);
  }

  /**
   * GET /facebook/assets/images
   * Lấy danh sách images đã upload vào ad account (/{ad_account_id}/adimages)
   * Query:
   * - internalAccountId (number, bắt buộc)
   * - accountId (string, bắt buộc)
   * - fields? (string "a,b,c" hoặc string[])
   * - limit? / after? / before?
   */
  @Get('images')
  getImages(
    @Req() req: any,
    @Query() q: ListFacebookImagesParams,
  ): Promise<FacebookResponse<FacebookAdImage>> {
    const userId = req.user?.id ?? req.user?.userId;
    return this.assetsService.getImages(userId, q);
  }

  /**
   * GET /facebook/assets/posts
   * Lấy danh sách Page posts phục vụ quảng cáo (/{page_id}/promotable_posts,...)
   * Query:
   * - internalAccountId (number, bắt buộc)
   * - pageId (string, bắt buộc)
   * - source? ('posts' | 'published_posts' | 'promotable_posts' | 'scheduled_posts')
   * - fields? / limit? / after? / before?
   */
  @Get('posts')
  getPagePosts(
    @Req() req: any,
    @Query() q: ListFacebookPostsParams,
  ): Promise<FacebookResponse<FacebookPagePost>> {
    const userId = req.user?.id ?? req.user?.userId;
    return this.assetsService.getPagePosts(userId, q);
  }

  /**
   * GET /facebook/assets/creatives
   * Lấy danh sách ad creatives của ad account (/{ad_account_id}/adcreatives)
   * Query:
   * - internalAccountId (number, bắt buộc)
   * - accountId (string, bắt buộc)
   * - fields? (string "a,b,c" hoặc string[])
   * - limit? / after? / before?
   */
  @Get('creatives')
  getCreatives(
    @Req() req: any,
    @Query() q: ListFacebookCreativesParams,
  ): Promise<FacebookResponse<FacebookAdCreative>> {
    const userId = req.user?.id ?? req.user?.userId;
    return this.assetsService.getCreatives(userId, q);
  }
}
