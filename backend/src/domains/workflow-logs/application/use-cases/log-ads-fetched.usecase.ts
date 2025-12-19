import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowAdEvent } from "../../domain/entities/workflow-ad-event.entity";
import { AdEventType, AdEventResult } from "../enums/workflow-log.enums";

export interface WorkflowLogContext {
  batchId: string;
  workflowRunId: string;
  workflowAccountRunId?: string;
  provider?: string;
  accountId?: string;
}

/**
 * Use case: Ghi FETCH cho danh sách ads (bulk)
 */
@Injectable()
export class LogAdsFetchedUseCase {
  constructor(
    @InjectRepository(WorkflowAdEvent)
    private readonly adRepo: Repository<WorkflowAdEvent>,
  ) {}

  async execute(
    ctx: WorkflowLogContext,
    ads: Array<{ adId: string; data?: any }>,
  ): Promise<void> {
    if (!ads?.length) return;
    const rows = ads.map((a) =>
      this.adRepo.create({
        batchId: ctx.batchId,
        workflowRunId: ctx.workflowRunId,
        workflowAccountRunId: ctx.workflowAccountRunId!,
        adId: a.adId,
        eventType: AdEventType.FETCH,
        result: AdEventResult.OK,
        data: a.data,
        eventAt: new Date(),
      }),
    );
    await this.adRepo.save(rows);
  }
}
