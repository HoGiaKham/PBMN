import {
  Controller,
  Get,
  Param,
  Post,
  Body,
  UseGuards,
  Delete,
  HttpCode,
  ParseIntPipe,
} from "@nestjs/common";
import { WorkflowService } from "./workflow.service";
import { CreateOrUpdateWorkflowDto } from "./dto/create-workflow.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@Controller("workflows")
@UseGuards(JwtAuthGuard)
export class WorkflowController {
  constructor(
    private readonly service: WorkflowService,
    private readonly procedure: WorkflowProducer,
  ) {}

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

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.delete(id);
  }

  @Post("run")
  async run(): Promise<HttpResult> {
    const result = await this.procedure.enqueueAutomation();
    return { success: true, message: "Chạy workflow thành công", data: result };
  }
}
