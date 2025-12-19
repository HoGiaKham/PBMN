import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowRun } from "../../domain/entities/workflow-run.entity";
import { WorkflowRunStatus } from "../enums/workflow-log.enums";

/**
 * Use case: Kết thúc workflow run
 */
@Injectable()
export class FinishWorkflowRunUseCase {
  constructor(
    @InjectRepository(WorkflowRun)
    private readonly runRepo: Repository<WorkflowRun>,
  ) {}

  async execute(
    runId: string,
    status: WorkflowRunStatus.COMPLETED | WorkflowRunStatus.FAILED,
    meta?: Record<string, any>,
  ): Promise<void> {
    await this.runRepo.update(runId, {
      status,
      finishedAt: new Date(),
      ...(meta ? { meta } : {}),
    });
  }
}
