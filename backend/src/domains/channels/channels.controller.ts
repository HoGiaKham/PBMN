import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ChannelsService } from "./channels.service";
import { Channel } from "./entities/channel.entity";
import { AllowedChannelDto } from "./dto/allowed-channel.dto";
import { GetChannelSettingsDto } from "./dto/get-channel-settings.dto";
import { ChannelSettingsResponseDto } from "./dto/channel-settings-response.dto";

@UseGuards(JwtAuthGuard)
@Controller("channels")
export class ChannelsController {
  constructor(private readonly channelService: ChannelsService) {}

  @Get()
  async getAll(
    @CurrentUserId() userId: number,
    @Query("accountId") accountId?: number,
    @Query("isActive") isActive?: string,
  ): Promise<Channel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.channelService.getAll(userId, accountId, active);
  }

  @Get("/allowed")
  async getAllowedChannels(
    @CurrentUserId() userId: number,
    @Query("accountId") accountId?: number,
    @Query("adChannelId") adChannelId?: number,
  ): Promise<AllowedChannelDto[]> {
    return await this.channelService.getAllowedChannels(
      userId,
      accountId,
      adChannelId,
    );
  }

  /**
   * Lấy settings cho nhiều channels
   * POST /channels/settings
   * Body: { channelIds: [1, 2, 3, ...] }
   * Response: {
   *   settings: {
   *     1: { channelId: 1, tags: [...], quickTemplateMessages: [...] },
   *     2: { channelId: 2, tags: [...], quickTemplateMessages: [...] },
   *     ...
   *   }
   * }
   * 
   * Notes:
   * - Có cache 5 phút cho mỗi channel
   * - Nên gọi với batch tối đa 20 channelIds mỗi lần
   */
  @Post("/settings")
  async getChannelSettings(
    @CurrentUserId() userId: number,
    @Body() dto: GetChannelSettingsDto,
  ): Promise<ChannelSettingsResponseDto> {
    return await this.channelService.getChannelSettings(userId, dto.channelIds);
  }

  @Get(":id")
  async getById(
    @CurrentUserId() userId: number,
    @Param("id") id: string,
  ): Promise<Channel> {
    return this.channelService.getById(userId, Number(id));
  }
}
