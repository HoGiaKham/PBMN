import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FacebookRequestDto } from "../facebook/dto";
import { FacebookPage } from "../facebook/types/facebook-page.type";
import { FacebookResponse } from "../facebook/types/facebook-response.type";
import { FacebookPageWithStatus } from "./dto/facebook-page-with-status.dto";
import { FacebookPagesService } from "./facebook-pages.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/pages")
export class FacebookPagesController {
  constructor(private readonly facebookPagesService: FacebookPagesService) {}

  /**
   * [GET] /facebook/pages
   * Lấy danh sách Fanpage mà người dùng có quyền quản lý từ Facebook.
   * @param accessToken - Facebook user access token
   * @returns Danh sách các trang (pages) của người dùng
   */
  @Get()
  getPages(
    @CurrentUserId() userId: number,
    @Query() params: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookPage>> {
    return this.facebookPagesService.getPages(userId, params);
  }

  @Get(":channelId/check-webhook")
  // @UseGuards(AuthGuard)
  async checkWebhook(
    @CurrentUserId() userId: number,
    @Param("channelId") channelId: number,
  ) {
    return this.facebookPagesService.checkWebhookStatus(userId, channelId);
  }
  /**
   * [GET] /facebook/pages/connect
   * Lưu thông tin các pages được kết nối vào hệ thống nội bộ
   * @param pages - Facebook pages được user chọn
   * @returns HttpResult
   */
  @Post("/connect")
  async connectPages(
    @CurrentUserId() userId: number,
    @Query("accountId") accountId: number,
    @Body() pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    const toConnect = pages.filter((page) => page.isConnected);
    if (toConnect.length) {
      await this.facebookPagesService.connectPages(
        userId,
        accountId,
        toConnect,
      );
    }

    const toDisconnect = pages.filter((page) => !page.isConnected);
    if (toDisconnect.length) {
      await this.facebookPagesService.disconnectPages(
        userId,
        accountId,
        toDisconnect,
      );
    }

    return {
      success: true,
      message: "Update page connection changes successfully",
    };
  }
}
