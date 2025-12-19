import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { CreateOrUpdateWorkflowDto } from "../../application/dto/create-workflow.dto";
import { ListSchedulersUseCase } from "../../application/use-cases/list-schedulers.usecase";
import { RemoveSchedulerUseCase } from "../../application/use-cases/remove-scheduler.usecase";
import { ListWorkflowsUseCase } from "../../application/use-cases/list-workflows.usecase";
import { FindWorkflowByIdUseCase } from "../../application/use-cases/find-workflow-by-id.usecase";
import { CreateOrUpdateWorkflowUseCase } from "../../application/use-cases/create-or-update-workflow.usecase";
import { DeleteWorkflowUseCase } from "../../application/use-cases/delete-workflow.usecase";
import { RunWorkflowUseCase } from "../../application/use-cases/run-workflow.usecase";

@Controller("workflows")
@UseGuards(JwtAuthGuard)
export class WorkflowController {
  constructor(
    private readonly listSchedulersUseCase: ListSchedulersUseCase,
    private readonly removeSchedulerUseCase: RemoveSchedulerUseCase,
    private readonly listWorkflowsUseCase: ListWorkflowsUseCase,
    private readonly findWorkflowByIdUseCase: FindWorkflowByIdUseCase,
    private readonly createOrUpdateWorkflowUseCase: CreateOrUpdateWorkflowUseCase,
    private readonly deleteWorkflowUseCase: DeleteWorkflowUseCase,
    private readonly runWorkflowUseCase: RunWorkflowUseCase,
  ) {}

  @Get("schedulers")
  async listSchedulers() {
    return this.listSchedulersUseCase.execute();
  }

  @Delete("schedulers")
  async removeSchedulers(@Query("repeatJobKey") repeatJobKey: string) {
    return this.removeSchedulerUseCase.execute(repeatJobKey);
  }

  @Get()
  findAll() {
    return this.listWorkflowsUseCase.execute();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.findWorkflowByIdUseCase.execute(id);
  }

  @Post()
  createOrUpdate(
    @CurrentUserId() userId: string,
    @Body() dto: CreateOrUpdateWorkflowDto,
  ) {
    return this.createOrUpdateWorkflowUseCase.execute(userId, dto);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@Param("id") id: string) {
    return this.deleteWorkflowUseCase.execute(id);
  }

  @Post("run")
  async run(
    @Body("workflows") workflows: Array<string | number> = [],
  ): Promise<HttpResult> {
    return this.runWorkflowUseCase.execute(workflows);
  }
}
