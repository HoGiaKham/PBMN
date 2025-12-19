import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowAccountRun } from "../../domain/entities/workflow-account-run.entity";
import { WorkflowAccountRunStatus } from "../enums/workflow-log.enums";

/**
 * Use case: Kết thúc workflow account run
 */
@Injectable()
export class FinishWorkflowAccountRunUseCase {
  constructor(
    @InjectRepository(WorkflowAccountRun)
    private readonly accRepo: Repository<WorkflowAccountRun>,
  ) {}

  async execute(
    workflowAccountRunId: string,
    status:
      | WorkflowAccountRunStatus.COMPLETED
      | WorkflowAccountRunStatus.FAILED,
    meta?: Record<string, any>,
  ): Promise<void> {
    await this.accRepo.update(workflowAccountRunId, {
      status,
      finishedAt: new Date(),
      ...(meta ? { meta } : {}),
    });
  }
}
