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
import { TelesalesFlowAssignmentService } from "./telesales-flow-assignment.service";
import { CreateTelesalesFlowAssignmentDto } from "./dto/create-telesales-flow-assignment.dto";
import { UpdateTelesalesFlowAssignmentDto } from "./dto/update-telesales-flow-assignment.dto";
import { ResolveTelesalesFlowUsersDto } from "./dto/resolve-telesales-flow-users.dto";
import { UpdateFlowAssignmentUserDto } from "./dto/update-flow-assignment-user.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";

@UseGuards(JwtAuthGuard)
@Controller("telesales-flow-assignments")
export class TelesalesFlowAssignmentController {
  constructor(
    private readonly flowService: TelesalesFlowAssignmentService,
  ) { }

  @Get()
  findAll() {
    return this.flowService.findAll();
  }

  @Get("available-channels")
  getAssignableChannels() {
    return this.flowService.getAssignableChannels();
  }

  @Get(":flowId/channels")
  getChannelsByFlowId(@Param("flowId") flowId: string) {
    return this.flowService.getChannelsByFlowId(flowId);
  }

  @Post("resolve-users")
  resolveUsers(@Body() dto: ResolveTelesalesFlowUsersDto) {
    return this.flowService.resolveUsers(dto);
  }

  @Get("lead/matrix")
  getLeadMatrix(@CurrentUserId() userId: string) {
    return this.flowService.getLeadAssignmentMatrix(userId);
  }

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateTelesalesFlowAssignmentDto,
  ) {
    return this.flowService.create(userId, dto);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.flowService.findOne(id);
  }

  @Patch(":id")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesFlowAssignmentDto,
    @CurrentUserId() userId: string,
  ) {
    return this.flowService.update(id, dto, userId);
  }

  @Patch(":id/users/:userId")
  updateFlowUser(
    @Param("id") flowId: string,
    @Param("userId") targetUserId: string,
    @Body() dto: UpdateFlowAssignmentUserDto,
    @CurrentUserId() userId: string,
  ) {
    return this.flowService.updateFlowUserAssignment(
      flowId,
      targetUserId,
      userId,
      dto.enabled,
    );
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.flowService.remove(id);
  }
}

