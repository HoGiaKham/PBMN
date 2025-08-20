// src/account/account.controller.ts
import {
  Controller,
  Get,
  ParseBoolPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Account } from './entities/account.entity';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { AccountsService } from './accounts.service';

@UseGuards(JwtAuthGuard)
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  async getAll(@CurrentUserId() userId: number): Promise<Account[]> {
    return this.accountsService.getAll(userId);
  }

  @Get('/ad-channels')
  async getAccountsWithAdChannelsByUser(
    @CurrentUserId() userId: number,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ): Promise<Account[]> {
    return this.accountsService.getAccountsWithAdChannelsByUser(
      userId,
      isActive,
    );
  }
}
