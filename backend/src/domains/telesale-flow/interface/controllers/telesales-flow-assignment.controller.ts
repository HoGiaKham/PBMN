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
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { CreateTelesalesFlowAssignmentDto } from "../../dto/create-telesales-flow-assignment.dto";
import { UpdateTelesalesFlowAssignmentDto } from "../../dto/update-telesales-flow-assignment.dto";
import { ResolveTelesalesFlowUsersDto } from "../../dto/resolve-telesales-flow-users.dto";
import { UpdateFlowAssignmentUserDto } from "../../dto/update-flow-assignment-user.dto";
import { FindAllTelesalesFlowAssignmentsUseCase } from "../../application/use-cases/find-all-telesales-flow-assignments.usecase";
import { FindTelesalesFlowAssignmentUseCase } from "../../application/use-cases/find-telesales-flow-assignment.usecase";
import { CreateTelesalesFlowAssignmentUseCase } from "../../application/use-cases/create-telesales-flow-assignment.usecase";
import { UpdateTelesalesFlowAssignmentUseCase } from "../../application/use-cases/update-telesales-flow-assignment.usecase";
import { DeleteTelesalesFlowAssignmentUseCase } from "../../application/use-cases/delete-telesales-flow-assignment.usecase";
import { ResolveTelesalesFlowUsersUseCase } from "../../application/use-cases/resolve-telesales-flow-users.usecase";
import { FindFlowByChannelIdUseCase } from "../../application/use-cases/find-flow-by-channel-id.usecase";
import { GetAssignableChannelsUseCase } from "../../application/use-cases/get-assignable-channels.usecase";
import { GetChannelsByFlowIdUseCase } from "../../application/use-cases/get-channels-by-flow-id.usecase";
import { GetLeadAssignmentMatrixUseCase } from "../../application/use-cases/get-lead-assignment-matrix.usecase";
import { UpdateFlowUserAssignmentUseCase } from "../../application/use-cases/update-flow-user-assignment.usecase";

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
    private readonly findFlowByChannelIdUseCase: FindFlowByChannelIdUseCase,
    private readonly getAssignableChannelsUseCase: GetAssignableChannelsUseCase,
    private readonly getChannelsByFlowIdUseCase: GetChannelsByFlowIdUseCase,
    private readonly getLeadAssignmentMatrixUseCase: GetLeadAssignmentMatrixUseCase,
    private readonly updateFlowUserAssignmentUseCase: UpdateFlowUserAssignmentUseCase,
  ) {}

  @Get()
  findAll() {
    return this.findAllUseCase.execute();
  }

  @Get("available-channels")
  getAssignableChannels() {
    return this.getAssignableChannelsUseCase.execute();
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

