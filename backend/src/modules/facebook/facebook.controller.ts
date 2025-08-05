import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { HttpResult } from "src/common/dto/http-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ConnectFacebookPageDto } from "./dto/connect-facebook-page.dto";
import { FacebookService } from "./facebook.service";

@UseGuards(JwtAuthGuard)
@Controller('facebook')
export class FacebookController {
  constructor(private readonly facebookService: FacebookService) { }

  @Post('/connect-account')
  async connectAccount(
    @CurrentUserId() userId: number,
    @Body('code') code: string
  ): Promise<HttpResult> {
    await this.facebookService.connectAccount(userId, code);
    return { success: true, message: 'Account connected successfully' };
  }

  @Get('/pages')
  getPages(@Query('accessToken') token: string) {
    return this.facebookService.getPages(token);
  }

  @Post('/connect-pages')
  async connectPages(
    @CurrentUserId() userId: number,
    @Body() pages: ConnectFacebookPageDto[],
  ): Promise<HttpResult> {
    await this.facebookService.connectPages(userId, pages);
    return { success: true, message: 'Pages connected successfully' };
  }
}
