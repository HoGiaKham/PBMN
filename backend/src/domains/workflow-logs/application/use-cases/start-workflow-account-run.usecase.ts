import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowAccountRun } from "../../domain/entities/workflow-account-run.entity";
import { WorkflowAccountRunStatus } from "../enums/workflow-log.enums";

/**
 * Use case: Bắt đầu workflow account run
 */
@Injectable()
export class StartWorkflowAccountRunUseCase {
  constructor(
    @InjectRepository(WorkflowAccountRun)
    private readonly accRepo: Repository<WorkflowAccountRun>,
  ) {}

  async execute(
    batchId: string,
    workflowRunId: string,
    provider: string,
    accountId: string,
    meta?: Record<string, any>,
  ): Promise<WorkflowAccountRun> {
    const ar = this.accRepo.create({
      batchId,
      workflowRunId,
      provider,
      accountId,
      startedAt: new Date(),
      status: WorkflowAccountRunStatus.RUNNING,
      meta,
    });
    return this.accRepo.save(ar);
  }
}
