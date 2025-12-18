import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookUploadAssetDto } from "src/domains/facebook-domain/facebook/dto/facebook-upload-asset.dto";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { FacebookVideo } from "src/domains/facebook-domain/facebook/types/facebook-video.type";
import { FacebookRequestDto } from "../../../facebook/dto";
import { GetVideosUseCase } from "../../application/use-cases/get-videos.usecase";
import { UploadVideoUseCase } from "../../application/use-cases/upload-video.usecase";

@UseGuards(JwtAuthGuard)
@Controller("facebook/videos")
export class FacebookVideosController {
  constructor(
    private readonly getVideosUseCase: GetVideosUseCase,
    private readonly uploadVideoUseCase: UploadVideoUseCase,
  ) {}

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
    @CurrentUserId() userId: string,
    @Body() body: FacebookUploadAssetDto,
  ) {
    return this.uploadVideoUseCase.execute(userId, body);
  }

  /**
   * GET /facebook/assets/videos
   * Lấy danh sách videos đã upload vào ad account (/{ad_account_id}/advideos)
   * Query:
   * - accountId (number, bắt buộc)
   * - accountId (string, bắt buộc)  - ví dụ: act_123...
   * - fields? (string "a,b,c" hoặc string[])
   * - limit? / after? / before?
   */
  @Get()
  getVideos(
    @CurrentUserId() userId: string,
    @Query() q: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookVideo>> {
    return this.getVideosUseCase.execute(userId, q);
  }
}

