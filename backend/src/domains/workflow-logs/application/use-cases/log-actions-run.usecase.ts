import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowActionEvent } from "../../domain/entities/workflow-action-event.entity";
import { ActionEventResult } from "../enums/workflow-log.enums";
import { WorkflowLogContext } from "./log-ads-fetched.usecase";

/**
 * Use case: Ghi nhiều ACTION (bulk)
 */
@Injectable()
export class LogActionsRunUseCase {
  constructor(
    @InjectRepository(WorkflowActionEvent)
    private readonly actionRepo: Repository<WorkflowActionEvent>,
  ) {}

  async execute(
    ctx: WorkflowLogContext,
    items: Array<{
      adId: string;
      action: string;
      ok: boolean;
      reason?: string;
      data?: any;
    }>,
  ): Promise<void> {
    if (!items?.length) return;
    const now = new Date();
    const rows = items.map((i) =>
      this.actionRepo.create({
        batchId: ctx.batchId,
        workflowRunId: ctx.workflowRunId,
        workflowAccountRunId: ctx.workflowAccountRunId!,
        adId: i.adId,
        action: i.action,
        result: i.ok ? ActionEventResult.SUCCESS : ActionEventResult.FAILED,
        reason: i.reason,
        data: i.data,
        actionAt: now,
      }),
    );
    await this.actionRepo.save(rows);
  }
}
