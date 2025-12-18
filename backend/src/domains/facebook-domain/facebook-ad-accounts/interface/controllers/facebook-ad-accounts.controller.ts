import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookResponse } from "../../../facebook/types/facebook-response.type";
import { FacebookAdAccount } from "../../../facebook/types/facebook-ad-account.type";
import { FacebookAdAccountWithStatus } from "../../application/dto/facebook-ad-account-with-status.dto";
import { FacebookRequestDto } from "../../../facebook/dto";
import { GetAdAccountsUseCase } from "../../application/use-cases/get-ad-accounts.usecase";
import { ConnectAdAccountsUseCase } from "../../application/use-cases/connect-ad-accounts.usecase";
import { DisconnectAdAccountsUseCase } from "../../application/use-cases/disconnect-ad-accounts.usecase";

@UseGuards(JwtAuthGuard)
@Controller("facebook/ad-accounts")
export class FacebookAdAccountsController {
  constructor(
    private readonly getAdAccountsUseCase: GetAdAccountsUseCase,
    private readonly connectAdAccountsUseCase: ConnectAdAccountsUseCase,
    private readonly disconnectAdAccountsUseCase: DisconnectAdAccountsUseCase,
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
    return this.getAdAccountsUseCase.execute(userId, params);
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
    await this.connectAdAccountsUseCase.execute(
      userId,
      accountId,
      toConnect,
    );
    const toDisconnect = adAccounts.filter((account) => !account.isConnected);
    await this.disconnectAdAccountsUseCase.execute(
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

