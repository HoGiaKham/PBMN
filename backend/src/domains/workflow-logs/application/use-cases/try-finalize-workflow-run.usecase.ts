import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository, Equal } from "typeorm";
import { WorkflowAccountRun } from "../../domain/entities/workflow-account-run.entity";
import { WorkflowRun } from "../../domain/entities/workflow-run.entity";
import {
  WorkflowAccountRunStatus,
  WorkflowRunStatus,
} from "../enums/workflow-log.enums";

/**
 * Use case: Thử "đóng" workflow run khi tất cả account run đã xong
 */
@Injectable()
export class TryFinalizeWorkflowRunUseCase {
  constructor(
    @InjectRepository(WorkflowAccountRun)
    private readonly accRepo: Repository<WorkflowAccountRun>,
    @InjectRepository(WorkflowRun)
    private readonly runRepo: Repository<WorkflowRun>,
  ) {}

  async execute(workflowRunId: string): Promise<void> {
    const [running, failed] = await Promise.all([
      this.accRepo.count({
        where: {
          workflowRunId: Equal(workflowRunId),
          status: Equal(WorkflowAccountRunStatus.RUNNING),
        },
      }),
      this.accRepo.count({
        where: {
          workflowRunId: Equal(workflowRunId),
          status: Equal(WorkflowAccountRunStatus.FAILED),
        },
      }),
    ]);

    if (running === 0) {
      await this.runRepo.update(workflowRunId, {
        status:
          failed > 0 ? WorkflowRunStatus.FAILED : WorkflowRunStatus.COMPLETED,
        finishedAt: new Date(),
      });
    }
  }
}
