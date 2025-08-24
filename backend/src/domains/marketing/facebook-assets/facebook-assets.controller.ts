import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FacebookAdCreative } from 'src/domains/facebook/types/facebook-ad-creative.type';
import { FacebookAdImage } from 'src/domains/facebook/types/facebook-image.type';
import { FacebookPagePost } from 'src/domains/facebook/types/facebook-page-post.type';
import { FacebookResponse } from 'src/domains/facebook/types/facebook-response.type';
import { FacebookVideo } from 'src/domains/facebook/types/facebook-video.type';
import { ListFacebookCreativesParams, ListFacebookImagesParams, ListFacebookPostsParams, ListFacebookVideosParams } from './dto/request.types';
import { FacebookAssetsService } from './facebook-assets.service';

@UseGuards(JwtAuthGuard)
@Controller('facebook/assets')
export class FacebookAssetsController {
  constructor(private readonly assetsService: FacebookAssetsService) { }

  /**
    * POST /facebook/assets/upload-from-url
    * Body:
    *  - internalAccountId: number (bắt buộc)
    *  - accountId: string  (bắt buộc, ví dụ act_123...)
    *  - url: string        (bắt buộc) - URL public
    *  - kind?: 'image' | 'video'      (tùy chọn, auto detect nếu bỏ trống)
    *  - title?: string, description?: string  (tùy chọn cho video)
    */
  @Post('upload-asset')
  async uploadAsset(
    @CurrentUserId() userId: number,
    @Body() body: any,
  ) {
    const internalAccountId = Number(body.internalAccountId);
    const accountId = String(body.accountId);
    const url = String(body.url);
    const kind = body.kind as 'image' | 'video' | undefined;
    const title = body.title ? String(body.title) : undefined;
    const description = body.description ? String(body.description) : undefined;

    return this.assetsService.uploadAsset(userId, {
      internalAccountId,
      accountId,
      url,
      kind,
      title,
      description,
    });
  }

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
  getVideos(
    @CurrentUserId() userId: number,
    @Query() q: ListFacebookVideosParams
  ): Promise<FacebookResponse<FacebookVideo>> {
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
    @CurrentUserId() userId: number,
    @Query() q: ListFacebookImagesParams,
  ): Promise<FacebookResponse<FacebookAdImage>> {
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
    @CurrentUserId() userId: number,
    @Query() q: ListFacebookPostsParams,
  ): Promise<FacebookResponse<FacebookPagePost>> {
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
    @CurrentUserId() userId: number,
    @Query() q: ListFacebookCreativesParams,
  ): Promise<FacebookResponse<FacebookAdCreative>> {
    return this.assetsService.getCreatives(userId, q);
  }
}
