import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ChannelsService } from './channels.service';
import { Channel } from './entities/channel.entity';

@UseGuards(JwtAuthGuard)
@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelService: ChannelsService) { }

  @Get()
  async getAll(
    @CurrentUserId() userId: number,
    @Query('accountId') accountId?: number,
    @Query('isActive') isActive?: string,
  ): Promise<Channel[]> {
    const active = isActive !== undefined ? isActive === 'true' : undefined;
    return await this.channelService.getAll(userId, accountId, active);
  }

  @Get(':id')
  async getById(
    @CurrentUserId() userId: number,
    @Param('id') id: string,
  ): Promise<Channel> {
    return this.channelService.getById(userId, Number(id));
  }
}
