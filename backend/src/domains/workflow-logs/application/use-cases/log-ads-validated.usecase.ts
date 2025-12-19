import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowAdEvent } from "../../domain/entities/workflow-ad-event.entity";
import { AdEventType, AdEventResult } from "../enums/workflow-log.enums";
import { WorkflowLogContext } from "./log-ads-fetched.usecase";

/**
 * Use case: Ghi VALIDATE cho nhiều ad (bulk)
 */
@Injectable()
export class LogAdsValidatedUseCase {
  constructor(
    @InjectRepository(WorkflowAdEvent)
    private readonly adRepo: Repository<WorkflowAdEvent>,
  ) {}

  async execute(
    ctx: WorkflowLogContext,
    items: Array<{
      adId: string;
      pass: boolean;
      reason?: string;
      ruleId?: string;
      data?: any;
    }>,
  ): Promise<void> {
    if (!items?.length) return;
    const now = new Date();
    const rows = items.map((i) =>
      this.adRepo.create({
        batchId: ctx.batchId,
        workflowRunId: ctx.workflowRunId,
        workflowAccountRunId: ctx.workflowAccountRunId!,
        adId: i.adId,
        eventType: AdEventType.VALIDATE,
        result: i.pass ? AdEventResult.PASS : AdEventResult.FAIL,
        reason: i.reason,
        ruleId: i.ruleId,
        data: i.data,
        eventAt: now,
      }),
    );
    await this.adRepo.save(rows);
  }
}
