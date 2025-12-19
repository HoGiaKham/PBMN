import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowRun } from "../../domain/entities/workflow-run.entity";
import { WorkflowRunStatus } from "../enums/workflow-log.enums";

/**
 * Use case: Bắt đầu workflow run
 */
@Injectable()
export class StartWorkflowRunUseCase {
  constructor(
    @InjectRepository(WorkflowRun)
    private readonly runRepo: Repository<WorkflowRun>,
  ) {}

  async execute(
    batchId: string,
    workflowId: string,
    workflowName: string,
    meta?: Record<string, any>,
  ): Promise<WorkflowRun> {
    const run = this.runRepo.create({
      batchId,
      workflowId,
      workflowName,
      startedAt: new Date(),
      status: WorkflowRunStatus.RUNNING,
      meta,
    });
    return this.runRepo.save(run);
  }
}
