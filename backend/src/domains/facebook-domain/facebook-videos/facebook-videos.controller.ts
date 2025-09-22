import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { FacebookVideo } from "src/domains/facebook-domain/facebook/types/facebook-video.type";
import { FacebookVideosService } from "./facebook-videos.service";
import { ListFacebookVideosParams } from "src/domains/facebook-domain/facebook/types/request.types";
import { UploadAssetParams } from "src/domains/facebook-domain/facebook/types/upload-asset-param.type";

@UseGuards(JwtAuthGuard)
@Controller("facebook/videos")
export class FacebookVideosController {
  constructor(private readonly videosService: FacebookVideosService) {}

  /**
   * POST /facebook/assets/upload-from-url
   * Body:
   *  - accountId: number (bắt buộc)
   *  - accountId: string  (bắt buộc, ví dụ act_123...)
   *  - url: string        (bắt buộc) - URL public
   *  - kind?: 'image' | 'video'      (tùy chọn, auto detect nếu bỏ trống)
   *  - title?: string, description?: string  (tùy chọn cho video)
   */
  @Post("upload")
  async uploadVideo(
    @CurrentUserId() userId: number,
    @Body() body: UploadAssetParams,
  ) {
    const accountId = Number(body.accountId);
    const providerAdChannelId = String(body.providerAdChannelId);
    const url = String(body.url);
    const title = body.title ? String(body.title) : undefined;
    const description = body.description ? String(body.description) : undefined;

    // validate cơ bản
    if (!accountId || !providerAdChannelId) {
      throw new BadRequestException("Missing accountId/providerAdChannelId");
    }
    if (!url || !/^https?:\/\//i.test(url)) {
      throw new BadRequestException("Invalid url");
    }
    if (!/\.(mp4|mov|m4v|avi|wmv|mkv)(\?|#|$)/i.test(url)) {
      throw new BadRequestException("URL must point to a video file");
    }

    return this.videosService.uploadVideo(userId, {
      accountId,
      providerAdChannelId,
      url,
      title,
      description,
    });
  }

  /**
   * GET /facebook/assets/videos
   * Lấy danh sách videos đã upload vào ad account (/{ad_account_id}/advideos)
   * Query:
   * - accountId (number, bắt buộc)
   * - accountId (string, bắt buộc)  — ví dụ: act_123...
   * - fields? (string "a,b,c" hoặc string[])
   * - limit? / after? / before?
   */
  @Get()
  getVideos(
    @CurrentUserId() userId: number,
    @Query() q: ListFacebookVideosParams,
  ): Promise<FacebookResponse<FacebookVideo>> {
    return this.videosService.getVideos(userId, q);
  }
}
