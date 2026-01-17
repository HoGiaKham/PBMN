import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { Channel } from "../../domain/entities/channel.entity";
import { AllowedChannelDto } from "../../application/dto/allowed-channel.dto";
import { GetChannelSettingsDto } from "../../application/dto/get-channel-settings.dto";
import { ChannelSettingsResponseDto } from "../../application/dto/channel-settings-response.dto";
import { UpdateAccountChannelRolesDto } from "../../application/dto/update-account-channel-roles.dto";
import { ToggleBlockUserDto } from "../../application/dto/toggle-block-user.dto";
import { GetAllChannelsUseCase } from "../../application/use-cases/get-all-channels.usecase";
import { GetChannelByIdUseCase } from "../../application/use-cases/get-channel-by-id.usecase";
import { GetAllowedChannelsUseCase } from "../../application/use-cases/get-allowed-channels.usecase";
import { GetChannelSettingsUseCase } from "../../application/use-cases/get-channel-settings.usecase";
import { UpdateAccountChannelRolesUseCase } from "../../application/use-cases/update-account-channel-roles.usecase";
import { ToggleBlockUserUseCase } from "../../application/use-cases/toggle-block-user.usecase";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { GetChannelConnectedUsersUseCase } from "../../application/use-cases/get-channel-connected-users.usecase";
import { TransferChannelOwnerUseCase } from "../../application/use-cases/transfer-channel-owner.usecase";

@UseGuards(JwtAuthGuard)
@Controller("channels")
export class ChannelsController {
  constructor(
    private readonly getAllChannelsUseCase: GetAllChannelsUseCase,
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
    private readonly getAllowedChannelsUseCase: GetAllowedChannelsUseCase,
    private readonly getChannelSettingsUseCase: GetChannelSettingsUseCase,
    private readonly updateAccountChannelRolesUseCase: UpdateAccountChannelRolesUseCase,
    private readonly toggleBlockUserUseCase: ToggleBlockUserUseCase,
    private readonly getChannelConnectedUsersUseCase: GetChannelConnectedUsersUseCase,
    private readonly transferChannelOwnerUseCase: TransferChannelOwnerUseCase,
  ) {}

  @Get()
  async getAll(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId?: string,
    @Query("isActive") isActive?: string,
  ): Promise<Channel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.getAllChannelsUseCase.execute(userId, accountId, active);
  }
  
  @Get(":channelId/connected-users")
  async getChannelConnectedUsers(
    @Req() req,
    @Param("channelId") channelId: string) {
    return this.getChannelConnectedUsersUseCase.execute(req.user.id,channelId);
  }

  @Post(":channelId/transfer-owner")
  async transferChannelOwner(
    @Param("channelId") channelId: string,
    @Body() body: { newOwnerId: string },
    @CurrentUserId() userId: string,
  ) {
    return this.transferChannelOwnerUseCase.execute(userId, channelId, body.newOwnerId);
  }

  @Get("/allowed")
  async getAllowedChannels(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId?: string,
    @Query("adChannelId") adChannelId?: string,
  ): Promise<AllowedChannelDto[]> {
    return await this.getAllowedChannelsUseCase.execute(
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
    return await this.getChannelSettingsUseCase.execute(userId, dto.channelIds);
  }

  @Patch("account-channels/roles")
  async updateAccountChannelRoles(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateAccountChannelRolesDto,
  ): Promise<{ updated: number }> {
    return this.updateAccountChannelRolesUseCase.execute(userId, dto);
  }

  @Post(":id/toggle-block-user")
  async toggleBlockUser(
    @CurrentUserId() userId: string,
    @Param("id") channelId: string,
    @Body() dto: ToggleBlockUserDto,
  ): Promise<HttpResult> {
    return this.toggleBlockUserUseCase.execute({
      userId,
      channelId,
      psid: dto.psid,
    });
  }

  @Get(":id")
  async getById(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<Channel> {
    return this.getChannelByIdUseCase.execute(userId, id);
  }
}
