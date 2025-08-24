import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FacebookPagesService } from './facebook-pages.service';
import { FacebookResponse } from '../facebook/types/facebook-response.type';
import { FacebookPage } from '../facebook/types/facebook-page.type';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { ConnectFacebookPageDto } from './dto/connect-page.dto';
import { HttpResult } from 'src/common/dto/http-result.dto';

@UseGuards(JwtAuthGuard)
@Controller('facebook/pages')
export class FacebookPagesController {
  constructor(private readonly facebookPagesService: FacebookPagesService) {}

  /**
   * [GET] /facebook/pages
   * Lấy danh sách Fanpage mà người dùng có quyền quản lý từ Facebook.
   * @param accessToken - Facebook user access token
   * @returns Danh sách các trang (pages) của người dùng
   */
  @Get()
  getPages(
    @Query('accessToken') accessToken: string,
  ): Promise<FacebookResponse<FacebookPage>> {
    return this.facebookPagesService.getPages(accessToken);
  }

  /**
   * [GET] /facebook/pages/connect
   * Lưu thông tin các pages được kết nối vào hệ thống nội bộ
   * @param pages - Facebook pages được user chọn
   * @returns HttpResult
   */
  @Post('/connect')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async connectPages(
    @CurrentUserId() userId: number,
    @Body() pages: ConnectFacebookPageDto[],
  ): Promise<HttpResult> {
    return this.facebookPagesService.connectPages(userId, pages);
  }
}
