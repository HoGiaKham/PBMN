import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository, Equal } from "typeorm";
import { WorkflowAccountRun } from "../../domain/entities/workflow-account-run.entity";
import { WorkflowAdEvent } from "../../domain/entities/workflow-ad-event.entity";
import { WorkflowActionEvent } from "../../domain/entities/workflow-action-event.entity";
import { AdEventType, AdEventResult } from "../enums/workflow-log.enums";

/**
 * Use case: Tổng hợp pass/fail theo account trong 1 batch
 */
@Injectable()
export class SummaryByAccountUseCase {
  constructor(
    @InjectRepository(WorkflowAccountRun)
    private readonly accRepo: Repository<WorkflowAccountRun>,
    @InjectRepository(WorkflowAdEvent)
    private readonly adRepo: Repository<WorkflowAdEvent>,
    @InjectRepository(WorkflowActionEvent)
    private readonly actionRepo: Repository<WorkflowActionEvent>,
  ) {}

  async execute(
    batchId: string,
    provider: string,
    accountId: string,
  ): Promise<{
    fetched: number;
    pass: number;
    fail: number;
    acted: number;
    workflowAccountRunId?: string;
  }> {
    const acc = await this.accRepo.findOne({
      where: { batchId, provider, accountId },
      order: { startedAt: "DESC" },
    });
    if (!acc) return { fetched: 0, pass: 0, fail: 0, acted: 0 };

    const [fetched, pass, fail, acted] = await Promise.all([
      this.adRepo.count({
        where: {
          workflowAccountRunId: acc.id,
          eventType: Equal(AdEventType.FETCH),
        },
      }),
      this.adRepo.count({
        where: {
          workflowAccountRunId: acc.id,
          eventType: Equal(AdEventType.VALIDATE),
          result: Equal(AdEventResult.PASS),
        },
      }),
      this.adRepo.count({
        where: {
          workflowAccountRunId: acc.id,
          eventType: Equal(AdEventType.VALIDATE),
          result: Equal(AdEventResult.FAIL),
        },
      }),
      this.actionRepo.count({
        where: { workflowAccountRunId: acc.id },
      }),
    ]);

    return { fetched, pass, fail, acted, workflowAccountRunId: acc.id };
  }
}
