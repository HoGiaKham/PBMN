import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ChannelsService } from "./channels.service";
import { Channel } from "./domain/entities/channel.entity";
import { AllowedChannelDto } from "./application/dto/allowed-channel.dto";
import { GetChannelSettingsDto } from "./application/dto/get-channel-settings.dto";
import { ChannelSettingsResponseDto } from "./application/dto/channel-settings-response.dto";
import { UpdateAccountChannelRolesDto } from "./application/dto/update-account-channel-roles.dto";

@UseGuards(JwtAuthGuard)
@Controller("channels")
export class ChannelsController {
  constructor(private readonly channelService: ChannelsService) {}

  @Get()
  async getAll(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId?: string,
    @Query("isActive") isActive?: string,
  ): Promise<Channel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.channelService.getAll(userId, accountId, active);
  }

  @Get("/allowed")
  async getAllowedChannels(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId?: string,
    @Query("adChannelId") adChannelId?: string,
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
   */
  @Post("/settings")
  async getChannelSettings(
    @CurrentUserId() userId: string,
    @Body() dto: GetChannelSettingsDto,
  ): Promise<ChannelSettingsResponseDto> {
    return await this.channelService.getChannelSettings(userId, dto.channelIds);
  }

  @Patch("account-channels/roles")
  async updateAccountChannelRoles(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateAccountChannelRolesDto,
  ): Promise<{ updated: number }> {
    return this.channelService.updateAccountChannelRoles(userId, dto);
  }

  @Get(":id")
  async getById(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<Channel> {
    return this.channelService.getById(userId, id);
  }
}
