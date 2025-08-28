import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { AdChannelsService } from "./ad-channels.service";
import { AdChannel } from "./entities/ad-channel.entity";

@UseGuards(JwtAuthGuard)
@Controller("ad-channels")
export class AdChannelsController {
  constructor(private readonly adChannelService: AdChannelsService) {}

  @Get()
  async getAll(
    @CurrentUserId() userId: number,
    @Query("accountId") accountId?: number,
    @Query("isActive") isActive?: string,
  ): Promise<AdChannel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.adChannelService.getAll(userId, accountId, active);
  }

  @Get(":id")
  async getById(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
  ): Promise<AdChannel> {
    return this.adChannelService.getById(userId, id);
  }
}
