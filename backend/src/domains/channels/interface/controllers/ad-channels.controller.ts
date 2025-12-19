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
import { UpdateAccountAdChannelRolesDto } from "../../application/dto/update-account-ad-channel-roles.dto";
import { AdChannel } from "../../domain/entities/ad-channel.entity";
import { GetAllAdChannelsUseCase } from "../../application/use-cases/get-all-ad-channels.usecase";
import { GetAllAdChannelsWithoutUserFilterUseCase } from "../../application/use-cases/get-all-ad-channels-without-user-filter.usecase";
import { GetAdChannelByIdUseCase } from "../../application/use-cases/get-ad-channel-by-id.usecase";
import { UpdateAccountAdChannelRolesUseCase } from "../../application/use-cases/update-account-ad-channel-roles.usecase";

@UseGuards(JwtAuthGuard)
@Controller("ad-channels")
export class AdChannelsController {
  constructor(
    private readonly getAllAdChannelsUseCase: GetAllAdChannelsUseCase,
    private readonly getAllAdChannelsWithoutUserFilterUseCase: GetAllAdChannelsWithoutUserFilterUseCase,
    private readonly getAdChannelByIdUseCase: GetAdChannelByIdUseCase,
    private readonly updateAccountAdChannelRolesUseCase: UpdateAccountAdChannelRolesUseCase,
  ) {}

  @Get()
  async getAll(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId?: string,
    @Query("isActive") isActive?: string,
  ): Promise<AdChannel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.getAllAdChannelsUseCase.execute(
      userId,
      accountId,
      active,
    );
  }

  @Get("all")
  async getAllWithoutUserFilter(
    @Query("accountId") accountId?: string,
    @Query("isActive") isActive?: string,
  ): Promise<AdChannel[]> {
    const active = isActive !== undefined ? isActive === "true" : undefined;
    return await this.getAllAdChannelsWithoutUserFilterUseCase.execute(
      accountId,
      active,
    );
  }

  @Patch("account-channels/roles")
  async updateAccountChannelRoles(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateAccountAdChannelRolesDto,
  ): Promise<{ updated: number }> {
    return this.updateAccountAdChannelRolesUseCase.execute(userId, dto);
  }

  @Get(":id")
  async getById(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<AdChannel> {
    return this.getAdChannelByIdUseCase.execute(userId, id);
  }
}
