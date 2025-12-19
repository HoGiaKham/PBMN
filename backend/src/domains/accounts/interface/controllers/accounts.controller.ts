// src/account/account.controller.ts
import {
  Controller,
  Get,
  ParseBoolPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { Account } from "../../domain/entities/account.entity";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { GetAllAccountsUseCase } from "../../application/use-cases/get-all-accounts.usecase";
import { GetAccountsWithAdChannelsByUserUseCase } from "../../application/use-cases/get-accounts-with-ad-channels-by-user.usecase";
import { LogoutAccountUseCase } from "../../application/use-cases/logout-account.usecase";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@UseGuards(JwtAuthGuard)
@Controller("accounts")
export class AccountsController {
  constructor(
    private readonly getAllAccountsUseCase: GetAllAccountsUseCase,
    private readonly getAccountsWithAdChannelsByUserUseCase: GetAccountsWithAdChannelsByUserUseCase,
    private readonly logoutAccountUseCase: LogoutAccountUseCase,
  ) {}

  @Get()
  async getAll(@CurrentUserId() userId: string): Promise<Account[]> {
    return this.getAllAccountsUseCase.execute(userId);
  }

  @Get("/ad-channels")
  async getAccountsWithAdChannelsByUser(
    @CurrentUserId() userId: string,
    @Query("isActive", new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ): Promise<Account[]> {
    return this.getAccountsWithAdChannelsByUserUseCase.execute(
      userId,
      isActive,
    );
  }

  @Post("/logout")
  async logout(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId?: string,
  ): Promise<HttpResult> {
    if (!accountId) {
      return {
        success: false,
        message: "accountId query parameter is required",
        errorCode: "VALIDATION_ERROR",
        statusCode: 400,
      };
    }

    const result = await this.logoutAccountUseCase.execute(userId, accountId);

    return {
      success: true,
      message: "Đăng xuất account thành công",
      data: result,
    };
  }
}
