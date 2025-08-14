import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { TableConfigService } from './table-config.service';
import { UpsertTableConfigDto } from './dto/upsert-table-config.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ListTableConfigQueryDto } from './dto/list-table-config.dto';
import { GetActiveConfigQueryDto } from './dto/get-active-config.dto';
import { SetActiveConfigDto } from './dto/set-active-config.dto';
import { CurrentUserId } from 'src/common/decorators/current-user-id.decorator';

@UseGuards(JwtAuthGuard)
@Controller('table-config')
export class TableConfigController {
  constructor(private readonly service: TableConfigService) { }

  // ---- Metadata ----
  @Get('metadata')
  getMetadata(@Query('withColumns') withColumns = 'true') {
    return this.service.getMetadata(withColumns !== 'false');
  }

  // ---- Table Configs ----

  @Get('configs')
  getAllConfigs(@CurrentUserId('userId') userId: number, @Query() query: ListTableConfigQueryDto) {
    return this.service.listConfigs(query);
  }

  @Post('configs')
  createConfig(@CurrentUserId('userId') userId: number, @Body() dto: UpsertTableConfigDto) {
    return this.service.createConfig(dto);
  }

  @Put('configs/:id')
  updateConfig(@CurrentUserId('userId') userId: number, @Param('id', ParseIntPipe) id: number, @Body() dto: UpsertTableConfigDto) {
    return this.service.updateConfig(id, dto);
  }

  @Delete('configs/:id')
  deleteConfig(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteConfig(id);
  }

  @Get('configs/:id')
  getConfig(@Param('id', ParseIntPipe) id: number) {
    return this.service.getConfig(id);
  }

  // ---- Allowed configs for a user ----
  @Get('configs/allowed')
  listAllowed(@CurrentUserId('userId') userId: number) {
    return this.service.listAllowedConfigs(userId);
  }

  // ---- Active config ----
  @Get('active')
  getActive(@Query() q: GetActiveConfigQueryDto) {
    return this.service.getActiveConfig(q);
  }

  @Put('active')
  setActive(@Body() dto: SetActiveConfigDto) {
    return this.service.setActiveConfig(dto);
  }
}
