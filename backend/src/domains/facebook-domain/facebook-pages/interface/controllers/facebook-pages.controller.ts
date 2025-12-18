import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FacebookRequestDto } from "../../../facebook/dto";
import { FacebookResponse } from "../../../facebook/types/facebook-response.type";
import { FacebookPageWithStatus } from "../../application/dto/facebook-page-with-status.dto";
import { GetPagesUseCase } from "../../application/use-cases/get-pages.usecase";
import { ConnectPagesUseCase } from "../../application/use-cases/connect-pages.usecase";
import { DisconnectPagesUseCase } from "../../application/use-cases/disconnect-pages.usecase";

@UseGuards(JwtAuthGuard)
@Controller("facebook/pages")
export class FacebookPagesController {
  constructor(
    private readonly getPagesUseCase: GetPagesUseCase,
    private readonly connectPagesUseCase: ConnectPagesUseCase,
    private readonly disconnectPagesUseCase: DisconnectPagesUseCase,
  ) {}

  /**
   * [GET] /facebook/pages
   * Lấy danh sách Fanpage mà người dùng có quyền quản lý từ Facebook.
   * @param accessToken - Facebook user access token
   * @returns Danh sách các trang (pages) của người dùng
   */
  @Get()
  getPages(
    @CurrentUserId() userId: string,
    @Query() params: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookPageWithStatus>> {
    return this.getPagesUseCase.execute(userId, params);
  }

  /**
   * [GET] /facebook/pages/connect
   * Lưu thông tin các pages được kết nối vào hệ thống nội bộ
   * @param pages - Facebook pages được user chọn
   * @returns HttpResult
   */
  @Post("/connect")
  async connectPages(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId: string,
    @Body() pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    const toConnect = pages.filter((page) => page.isConnected);
    const toDisconnect = pages.filter((page) => !page.isConnected);

    let connectResult: HttpResult | null = null;
    let disconnectResult: HttpResult | null = null;

    // Connect pages nếu có
    if (toConnect.length) {
      connectResult = await this.connectPagesUseCase.execute(
        userId,
        accountId,
        toConnect,
      );
    }

    // Disconnect pages nếu có
    if (toDisconnect.length) {
      disconnectResult = await this.disconnectPagesUseCase.execute(
        userId,
        accountId,
        toDisconnect,
      );
    }

    // Nếu có lỗi ở connect, trả về lỗi ngay
    if (connectResult && !connectResult.success) {
      return connectResult;
    }

    // Nếu có lỗi ở disconnect, trả về lỗi ngay
    if (disconnectResult && !disconnectResult.success) {
      return disconnectResult;
    }

    // Merge data từ cả 2 kết quả
    const connectData = connectResult?.data || {};
    const disconnectData = disconnectResult?.data || {};

    return {
      success: true,
      message: "Update page connection changes successfully",
      data: {
        ...connectData,
        ...disconnectData,
        // Giữ nguyên pageChannelMap từ connectPages để frontend có thể update state
        pageChannelMap: connectData.pageChannelMap || [],
      },
    };
  }
}

