import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookAdImage } from "src/domains/facebook-domain/facebook/types/facebook-image.type";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import {
  FacebookRequestDto,
  FacebookUploadAssetDto,
} from "../../../facebook/dto";
import { GetImagesUseCase } from "../../application/use-cases/get-images.usecase";
import { UploadImageUseCase } from "../../application/use-cases/upload-image.usecase";

@UseGuards(JwtAuthGuard)
@Controller("facebook/images")
export class FacebookImagesController {
  constructor(
    private readonly getImagesUseCase: GetImagesUseCase,
    private readonly uploadImageUseCase: UploadImageUseCase,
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
  async uploadImage(
    @CurrentUserId() userId: string,
    @Body() body: FacebookUploadAssetDto,
  ) {
    return this.uploadImageUseCase.execute(userId, body);
  }

  /**
   * GET /facebook/assets/images
   * Lấy danh sách images đã upload vào ad account (/{ad_account_id}/adimages)
   * Query:
   * - accountId (number, bắt buộc)
   * - providerAdChannelId (string, bắt buộc)
   * - fields? (string "a,b,c" hoặc string[])
   * - limit? / after? / before?
   */
  @Get()
  getImages(
    @CurrentUserId() userId: string,
    @Query() q: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookAdImage>> {
    return this.getImagesUseCase.execute(userId, q);
  }
}
