import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { CreateOrUpdateWorkflowDto } from "./dto/create-workflow.dto";
import { WorkflowService } from "./workflow.service";

@Controller("workflows")
@UseGuards(JwtAuthGuard)
export class WorkflowController {
  constructor(private readonly service: WorkflowService) {}

  @Get("schedulers")
  async listSchedulers() {
    return this.service.listSchedulers();
  }

  @Delete("schedulers")
  async removeSchedulers(@Query("repeatJobKey") repeatJobKey: string) {
    return this.service.removeSchedulers(repeatJobKey);
  }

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
  async run(@Body("workflows") workflows: number[]): Promise<HttpResult> {
    return this.service.run(workflows);
  }
}
