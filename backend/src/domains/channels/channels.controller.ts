import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ChannelsService } from './channels.service';

@UseGuards(JwtAuthGuard)
@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelService: ChannelsService) { }

  @Get()
  async getAll(
    @CurrentUserId() userId: number,
    @Query('isActive') isActive?: string
  ) {
    const active = isActive !== undefined ? isActive === 'true' : undefined;
    return await this.channelService.getAll(userId, active);
  }
}
