import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FacebookService } from "./facebook.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook")
export class FacebookController {
  constructor(private readonly facebookService: FacebookService) {}

  @Post("/connect-account")
  async connectAccount(
    @CurrentUserId() userId: number,
    @Body("code") code: string,
  ): Promise<HttpResult> {
    return this.facebookService.connectAccount(userId, code);
  }
}
