import { Body, Controller, Get, Post, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) { }

  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.login(loginDto);
    res.cookie('auth_token', result.access_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
    });
    return { message: 'Login successfully' }
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    // Xóa cookie bằng cách đặt lại với thời gian hết hạn là quá khứ
    res.clearCookie('auth_token', {
      httpOnly: true,
      secure: false, // true nếu dùng HTTPS
      sameSite: 'lax',
      path: '/', // phải khớp với path lúc set cookie
    })

    return { message: 'Logout successfully' }
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@CurrentUserId() userId: string) {
    return this.authService.getProfile(userId);
  }
}
