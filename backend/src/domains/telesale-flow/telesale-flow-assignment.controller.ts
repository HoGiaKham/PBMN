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
import { TelesaleFlowAssignmentService } from "./telesale-flow-assignment.service";
import { CreateTelesaleFlowAssignmentDto } from "./dto/create-telesale-flow-assignment.dto";
import { UpdateTelesaleFlowAssignmentDto } from "./dto/update-telesale-flow-assignment.dto";
import { ResolveTelesaleFlowUsersDto } from "./dto/resolve-telesale-flow-users.dto";
import { UpdateFlowAssignmentUserDto } from "./dto/update-flow-assignment-user.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";

@UseGuards(JwtAuthGuard)
@Controller("telesale-flow-assignments")
export class TelesaleFlowAssignmentController {
  constructor(
    private readonly flowService: TelesaleFlowAssignmentService,
  ) {}

  @Get()
  findAll() {
    return this.flowService.findAll();
  }

  @Get("available-channels")
  getAssignableChannels() {
    return this.flowService.getAssignableChannels();
  }

  @Post("resolve-users")
  resolveUsers(@Body() dto: ResolveTelesaleFlowUsersDto) {
    return this.flowService.resolveUsers(dto);
  }

  @Get("lead/matrix")
  getLeadMatrix(@CurrentUserId() userId: string) {
    return this.flowService.getLeadAssignmentMatrix(userId);
  }

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateTelesaleFlowAssignmentDto,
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
    @Body() dto: UpdateTelesaleFlowAssignmentDto,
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

