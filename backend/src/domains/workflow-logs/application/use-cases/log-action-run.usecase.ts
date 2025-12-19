import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowActionEvent } from "../../domain/entities/workflow-action-event.entity";
import { ActionEventResult } from "../enums/workflow-log.enums";
import { WorkflowLogContext } from "./log-ads-fetched.usecase";

/**
 * Use case: Ghi ACTION 1 ad
 */
@Injectable()
export class LogActionRunUseCase {
  constructor(
    @InjectRepository(WorkflowActionEvent)
    private readonly actionRepo: Repository<WorkflowActionEvent>,
  ) {}

  async execute(
    ctx: WorkflowLogContext,
    adId: string,
    action: string,
    ok: boolean,
    options?: { reason?: string; data?: any },
  ): Promise<void> {
    const row = this.actionRepo.create({
      batchId: ctx.batchId,
      workflowRunId: ctx.workflowRunId,
      workflowAccountRunId: ctx.workflowAccountRunId!,
      adId,
      action,
      result: ok ? ActionEventResult.SUCCESS : ActionEventResult.FAILED,
      reason: options?.reason,
      data: options?.data,
      actionAt: new Date(),
    });
    await this.actionRepo.save(row);
  }
}
