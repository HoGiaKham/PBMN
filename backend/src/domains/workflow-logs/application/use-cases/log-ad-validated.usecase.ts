import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowAdEvent } from "../../domain/entities/workflow-ad-event.entity";
import { AdEventType, AdEventResult } from "../enums/workflow-log.enums";
import { WorkflowLogContext } from "./log-ads-fetched.usecase";

/**
 * Use case: Ghi VALIDATE cho 1 ad
 */
@Injectable()
export class LogAdValidatedUseCase {
  constructor(
    @InjectRepository(WorkflowAdEvent)
    private readonly adRepo: Repository<WorkflowAdEvent>,
  ) {}

  async execute(
    ctx: WorkflowLogContext,
    adId: string,
    pass: boolean,
    options?: { reason?: string; ruleId?: string; data?: any },
  ): Promise<void> {
    const row = this.adRepo.create({
      batchId: ctx.batchId,
      workflowRunId: ctx.workflowRunId,
      workflowAccountRunId: ctx.workflowAccountRunId!,
      adId,
      eventType: AdEventType.VALIDATE,
      result: pass ? AdEventResult.PASS : AdEventResult.FAIL,
      reason: options?.reason,
      ruleId: options?.ruleId,
      data: options?.data,
      eventAt: new Date(),
    });
    await this.adRepo.save(row);
  }
}
