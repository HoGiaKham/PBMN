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
import { FacebookAdImage } from "src/domains/facebook-domain/facebook/types/facebook-image.type";
import { FacebookResponse } from "src/domains/facebook-domain/facebook/types/facebook-response.type";
import { FacebookImagesService } from "./facebook-images.service";
import { ListFacebookImagesParams } from "src/domains/facebook-domain/facebook/types/request.types";

@UseGuards(JwtAuthGuard)
@Controller("facebook/images")
export class FacebookImagesController {
  constructor(private readonly imagesService: FacebookImagesService) {}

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
  async uploadImage(@CurrentUserId() userId: number, @Body() body: any) {
    const accountId = Number(body.accountId);
    const providerAdChannelId = String(body.providerAdChannelId);
    const url = String(body.url);
    const title = body.title ? String(body.title) : undefined;
    const description = body.description ? String(body.description) : undefined;

    // validate cơ bản
    if (!accountId || !providerAdChannelId) {
      throw new BadRequestException("Missing accountId/accountId");
    }
    if (!url || !/^https?:\/\//i.test(url)) {
      throw new BadRequestException("Invalid url");
    }
    if (!/\.(jpe?g|png|gif|webp|bmp|tiff?)(\?|#|$)/i.test(url)) {
      throw new BadRequestException("URL must point to an image file");
    }

    return this.imagesService.uploadImage(userId, {
      accountId,
      providerAdChannelId,
      url,
      title,
      description,
    });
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
    @CurrentUserId() userId: number,
    @Query() q: ListFacebookImagesParams,
  ): Promise<FacebookResponse<FacebookAdImage>> {
    return this.imagesService.getImages(userId, q);
  }
}
