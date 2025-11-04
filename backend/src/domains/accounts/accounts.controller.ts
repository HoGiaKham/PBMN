// src/account/account.controller.ts
import {
  Controller,
  Get,
  ParseBoolPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { Account } from "./entities/account.entity";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { AccountsService } from "./accounts.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@UseGuards(JwtAuthGuard)
@Controller("accounts")
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  async getAll(@CurrentUserId() userId: number): Promise<Account[]> {
    return this.accountsService.getAll(userId);
  }

  @Get("/ad-channels")
  async getAccountsWithAdChannelsByUser(
    @CurrentUserId() userId: number,
    @Query("isActive", new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ): Promise<Account[]> {
    return this.accountsService.getAccountsWithAdChannelsByUser(
      userId,
      isActive,
    );
  }

  @Post("/logout")
  async logout(
    @CurrentUserId() userId: number,
    @Query("accountId") accountId?: number,
  ): Promise<HttpResult> {
    if (!accountId) {
      return {
        success: false,
        message: "accountId query parameter is required",
        errorCode: "VALIDATION_ERROR",
        statusCode: 400,
      };
    }

    const result = await this.accountsService.logout(userId, accountId);

    return {
      success: true,
      message: "Đăng xuất account thành công",
      data: result,
    };
  }
}
