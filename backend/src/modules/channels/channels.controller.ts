import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ChannelsService } from './channels.service';
import { CreateOrUpdateChannelDto } from './dto/create-or-update-channel.dto';

@UseGuards(JwtAuthGuard)
@Controller('accounts')
export class ChannelsController {
  constructor(private readonly channelService: ChannelsService) { }

  @Post()
  async createOrUpdate(@Body() dto: CreateOrUpdateChannelDto) {
    const result = await this.channelService.createOrUpdate(dto);
    return { success: true, data: result };
  }

  @Get()
  async getAll() {
    const channels = await this.channelService.getAll();
    return { success: true, data: channels };
  }

  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    const channel = await this.channelService.getById(id);
    return { success: true, data: channel };
  }
}
