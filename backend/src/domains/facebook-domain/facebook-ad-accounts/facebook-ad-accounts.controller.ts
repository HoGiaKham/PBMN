import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "../facebook/types/facebook-response.type";
import { FacebookAdAccountsService } from "./facebook-ad-accounts.service";
import { FacebookAdAccount } from "../facebook/types/facebook-ad-account.type";
import { FacebookAdAccountWithStatus } from "./dto/facebook-ad-account-with-status.dto";
import { FacebookRequestDto } from "../facebook/dto";

@UseGuards(JwtAuthGuard)
@Controller("facebook/ad-accounts")
export class FacebookAdAccountsController {
  constructor(
    private readonly facebookAdAccountService: FacebookAdAccountsService,
  ) {}

  /**
   * [GET] /facebook/ad-accounts?accessToken=...
   * Lấy danh sách tài khoản quảng cáo mà người dùng có quyền.
   */
  @Get()
  async getAdAccounts(
    @CurrentUserId() userId: string,
    @Query() params: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookAdAccount>> {
    return this.facebookAdAccountService.getAdAccounts(userId, params);
  }

  /**
   * [POST] /facebook/ad-accounts/connect
   * Lưu (kết nối) các ad accounts được chọn vào hệ thống nội bộ
   */
  @Post("/connect")
  async connectAdAccounts(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId: string,
    @Body() adAccounts: FacebookAdAccountWithStatus[],
  ): Promise<HttpResult> {
    const toConnect = adAccounts.filter((account) => account.isConnected);
    await this.facebookAdAccountService.connectAdAccounts(
      userId,
      accountId,
      toConnect,
    );
    const toDisconnect = adAccounts.filter((account) => !account.isConnected);
    await this.facebookAdAccountService.disconnectAdAccounts(
      userId,
      accountId,
      toDisconnect,
    );

    return {
      success: true,
      message: "Update changes sucessfully",
    };
  }
}
