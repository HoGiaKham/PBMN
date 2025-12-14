import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateTelesalesFlowAssignmentDto } from "../../application/dto/create-telesales-flow-assignment.dto";
import { ResolveTelesalesFlowUsersDto } from "../../application/dto/resolve-telesales-flow-users.dto";
import { UpdateFlowAssignmentUserDto } from "../../application/dto/update-flow-assignment-user.dto";
import { UpdateTelesalesFlowAssignmentDto } from "../../application/dto/update-telesales-flow-assignment.dto";
import { CreateTelesalesFlowAssignmentUseCase } from "../../application/use-cases/create-telesales-flow-assignment.usecase";
import { DeleteTelesalesFlowAssignmentUseCase } from "../../application/use-cases/delete-telesales-flow-assignment.usecase";
import { FindAllTelesalesFlowAssignmentsUseCase } from "../../application/use-cases/find-all-telesales-flow-assignments.usecase";
import { FindTelesalesFlowAssignmentUseCase } from "../../application/use-cases/find-telesales-flow-assignment.usecase";
import { GetAssignableChannelsUseCase } from "../../application/use-cases/get-assignable-channels.usecase";
import { GetChannelsByFlowIdUseCase } from "../../application/use-cases/get-channels-by-flow-id.usecase";
import { GetLeadAssignmentMatrixUseCase } from "../../application/use-cases/get-lead-assignment-matrix.usecase";
import { ResolveTelesalesFlowUsersUseCase } from "../../application/use-cases/resolve-telesales-flow-users.usecase";
import { UpdateFlowUserAssignmentUseCase } from "../../application/use-cases/update-flow-user-assignment.usecase";
import { UpdateTelesalesFlowAssignmentUseCase } from "../../application/use-cases/update-telesales-flow-assignment.usecase";
import { GetChannelsLookupUseCase } from "../../application/use-cases/get-channels-lookup.usecase";

@UseGuards(JwtAuthGuard)
@Controller("telesales-flow-assignments")
export class TelesalesFlowAssignmentController {
  constructor(
    private readonly findAllUseCase: FindAllTelesalesFlowAssignmentsUseCase,
    private readonly findOneUseCase: FindTelesalesFlowAssignmentUseCase,
    private readonly createUseCase: CreateTelesalesFlowAssignmentUseCase,
    private readonly updateUseCase: UpdateTelesalesFlowAssignmentUseCase,
    private readonly deleteUseCase: DeleteTelesalesFlowAssignmentUseCase,
    private readonly resolveUsersUseCase: ResolveTelesalesFlowUsersUseCase,
    private readonly getAssignableChannelsUseCase: GetAssignableChannelsUseCase,
    private readonly getChannelsByFlowIdUseCase: GetChannelsByFlowIdUseCase,
    private readonly getLeadAssignmentMatrixUseCase: GetLeadAssignmentMatrixUseCase,
    private readonly updateFlowUserAssignmentUseCase: UpdateFlowUserAssignmentUseCase,
    private readonly getChannelsLookupUseCase: GetChannelsLookupUseCase,
  ) { }

  @Get()
  findAll() {
    return this.findAllUseCase.execute();
  }

  @Get("available-channels")
  getAssignableChannels() {
    return this.getAssignableChannelsUseCase.execute();
  }

  @Get("channels-lookup")
  getChannelsLookup() {
    return this.getChannelsLookupUseCase.execute();
  }

  @Get(":flowId/channels")
  getChannelsByFlowId(@Param("flowId") flowId: string) {
    return this.getChannelsByFlowIdUseCase.execute(flowId);
  }

  @Post("resolve-users")
  resolveUsers(@Body() dto: ResolveTelesalesFlowUsersDto) {
    return this.resolveUsersUseCase.execute(dto);
  }

  @Get("lead/matrix")
  getLeadMatrix(@CurrentUserId() userId: string) {
    return this.getLeadAssignmentMatrixUseCase.execute(userId);
  }

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateTelesalesFlowAssignmentDto,
  ) {
    return this.createUseCase.execute(userId, dto);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.findOneUseCase.execute(id);
  }

  @Patch(":id")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesFlowAssignmentDto,
    @CurrentUserId() userId: string,
  ) {
    return this.updateUseCase.execute(id, dto, userId);
  }

  @Patch(":id/users/:userId")
  updateFlowUser(
    @Param("id") flowId: string,
    @Param("userId") targetUserId: string,
    @Body() dto: UpdateFlowAssignmentUserDto,
    @CurrentUserId() userId: string,
  ) {
    return this.updateFlowUserAssignmentUseCase.execute(
      flowId,
      targetUserId,
      userId,
      dto.enabled,
    );
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.deleteUseCase.execute(id);
  }
}
