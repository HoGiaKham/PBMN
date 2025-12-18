import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ConnectFacebookAccountUseCase } from "../../application/use-cases/connect-facebook-account.usecase";

@UseGuards(JwtAuthGuard)
@Controller("facebook")
export class FacebookController {
  constructor(
    private readonly connectFacebookAccountUseCase: ConnectFacebookAccountUseCase,
  ) {}

  @Post("/connect-account")
  async connectAccount(
    @CurrentUserId() userId: string,
    @Body("code") code: string,
  ): Promise<HttpResult> {
    return this.connectFacebookAccountUseCase.execute(userId, code);
  }
}

