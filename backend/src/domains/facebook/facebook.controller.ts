import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common"
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator"
import { HttpResult } from "src/common/dto/http-result.dto"
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard"
import { ConnectFacebookPageDto } from "./dto/connect-page.dto"
import { FacebookService } from "./facebook.service"
import { FacebookAdAccount } from "./types/facebook-ad-account.type"
import { FacebookPage } from "./types/facebook-page.type"
import { FacebookResponse } from "./types/paging-response.type"

@UseGuards(JwtAuthGuard)
@Controller('facebook')
export class FacebookController {
  constructor(
    private readonly facebookService: FacebookService

  ) { }

  /**
   * [GET] /facebook/pages
   * Lấy danh sách Fanpage mà người dùng có quyền quản lý từ Facebook.
   * @param accessToken - Facebook user access token
   * @returns Danh sách các trang (pages) của người dùng
   */
  @Get('/pages')
  // @UseInterceptors(CacheFromQueryInterceptor)
  getPages(@Query('accessToken') accessToken: string): Promise<FacebookResponse<FacebookPage>> {
    return this.facebookService.getPages(accessToken)
  }

  @Get('ad-accounts')
  async getAdAccounts(@Query('accessToken') accessToken: string): Promise<FacebookResponse<FacebookAdAccount>> {
    return this.facebookService.getAdAccounts(accessToken)
  }

  @Post('/connect-account')
  async connectAccount(@CurrentUserId() userId: number, @Body('code') code: string): Promise<HttpResult> {
    return this.facebookService.connectAccount(userId, code)
  }

  @Post('/connect-pages')
  async connectPages(@CurrentUserId() userId: number, @Body() pages: ConnectFacebookPageDto[]): Promise<HttpResult> {
    return this.facebookService.connectPages(userId, pages)
  }
}
