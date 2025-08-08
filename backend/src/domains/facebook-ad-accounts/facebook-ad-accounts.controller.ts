import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { HttpResult } from 'src/common/dto/http-result.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FacebookResponse } from '../facebook/types/facebook-response.type';
import { ConnectFacebookAdAccountDto } from './dto/connect-ad-account.dto';
import { FacebookAdAccountsService } from './facebook-ad-accounts.service';
import { FacebookAdAccount } from './types/facebook-ad-account.type';

@UseGuards(JwtAuthGuard)
@Controller('facebook/ad-accounts')
export class FacebookAdAccountsController {
	constructor(private readonly facebookAdAccountService: FacebookAdAccountsService) { }

	/**
	 * [GET] /facebook/ad-accounts?accessToken=...
	 * Lấy danh sách tài khoản quảng cáo mà người dùng có quyền.
	 */
	@Get()
	async getAdAccounts(@Query('accessToken') accessToken: string): Promise<FacebookResponse<FacebookAdAccount>> {
		return this.facebookAdAccountService.getAdAccounts(accessToken);
	}

	@Post('/connect')
	async connectAccount(@CurrentUserId() userId: number, @Body() accounts: ConnectFacebookAdAccountDto[]): Promise<HttpResult> {
		return this.facebookAdAccountService.connectAccount(userId, accounts)
	}
}


