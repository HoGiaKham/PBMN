import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { AdChannelsService } from "./ad-channels.service";
import { UpdateAccountAdChannelRolesDto } from "./application/dto/update-account-ad-channel-roles.dto";
import { AdChannel } from "./domain/entities/ad-channel.entity";

@UseGuards(JwtAuthGuard)
@Controller("ad-channels")
export class AdChannelsController {
  constructor(private readonly adChannelService: AdChannelsService) {}

  @Get()
  async getAll(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId?: string,
    @Query("isActive") isActive?: string,
  ): Promise<AdChannel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.adChannelService.getAll(userId, accountId, active);
  }

  @Get("all")
  async getAllWithoutUserFilter(
    @Query("accountId") accountId?: string,
    @Query("isActive") isActive?: string,
  ): Promise<AdChannel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.adChannelService.getAllWithoutUserFilter(
      accountId,
      active,
    );
  }

  @Patch("account-channels/roles")
  async updateAccountChannelRoles(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateAccountAdChannelRolesDto,
  ): Promise<{ updated: number }> {
    return this.adChannelService.updateAccountAdChannelRoles(userId, dto);
  }

  @Get(":id")
  async getById(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<AdChannel> {
    return this.adChannelService.getById(userId, id);
  }
}
