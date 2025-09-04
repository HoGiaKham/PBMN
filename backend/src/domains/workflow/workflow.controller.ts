import { Controller, Get, Param, Post, Body, UseGuards } from "@nestjs/common";
import { WorkflowService } from "./workflow.service";
import { CreateOrUpdateWorkflowDto } from "./dto/create-workflow.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";

@Controller("workflows")
@UseGuards(JwtAuthGuard)
export class WorkflowController {
  constructor(private readonly service: WorkflowService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(":id")
  findOne(@Param("id") id: number) {
    return this.service.findOne(id);
  }

  @Post()
  createOrUpdate(
    @CurrentUserId() userId: number,
    @Body() dto: CreateOrUpdateWorkflowDto,
  ) {
    return this.service.createOrUpdate(userId, dto);
  }
}
