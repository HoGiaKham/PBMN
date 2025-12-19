import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { WorkflowAccountRunStatus } from "src/domains/workflow-logs/application/enums/workflow-log.enums";
import { FinishWorkflowAccountRunUseCase } from "src/domains/workflow-logs/application/use-cases/finish-workflow-account-run.usecase";
import { TryFinalizeWorkflowRunUseCase } from "src/domains/workflow-logs/application/use-cases/try-finalize-workflow-run.usecase";
import {
  WorkflowActionJob,
  WorkflowActionProcessJob,
} from "src/interfaces/queue/interfaces/workflow-jobs";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";

@Injectable()
export class WorkflowActionHandler implements IJobHandler<WorkflowActionJob> {
  private readonly logger = new Logger(WorkflowActionHandler.name);
  readonly key = JOBS.WORKFLOW_ACTION;

  constructor(
    private readonly workflowProducer: WorkflowProducer,
    private readonly finishWorkflowAccountRunUseCase: FinishWorkflowAccountRunUseCase,
    private readonly tryFinalizeWorkflowRunUseCase: TryFinalizeWorkflowRunUseCase,
  ) {}

  async handle(job: Job<WorkflowActionJob>) {
    const { _ctx } = job.data;
    const childrenValues = await job.getChildrenValues();

    const actionMap = new Map<string, Set<FacebookAd>>();

    for (const value of Object.values(childrenValues)) {
      const { ad, actions } = value;
      for (const actionId of actions || []) {
        if (!actionMap.has(actionId)) {
          actionMap.set(actionId, new Set());
        }
        actionMap.get(actionId)!.add(ad);
      }
    }

    const actionSuccess = 0;
    const actionFailed = 0;

    // Thực thi & log từng action/ad
    for (const [actionId, adSet] of actionMap.entries()) {
      const action = job.data.metadata.nodes?.[actionId];

      if (action?.data?.action) {
        const payload: WorkflowActionProcessJob = {
          currentNodeId: actionId,
          accountId: job.data.accountId,
          channelId: job.data.channelId,
          providerChannelId: job.data.providerChannelId,
          accessToken: job.data.accessToken,
          workflowId: job.data.workflowId,
          _ctx: job.data._ctx,
          metadata: job.data.metadata,
          actionType: action.data.action,
          adSet: Array.from(adSet),
        };

        await this.workflowProducer.enqueueActionProcessor(payload);
      }
      // for (const ad of adSet) {
      //   try {
      //     // 🔧 TODO: gọi API thực tế để thực thi action, ví dụ pause/update...

      //     const ok = true; // giả định thành công

      //     await this.logs.actionRun(
      //       {
      //         batchId: _ctx.batchId,
      //         workflowRunId: _ctx.workflowRunId,
      //         workflowAccountRunId: _ctx.workflowAccountRunId,
      //       },
      //       String((ad as any).id),
      //       actionId,
      //       ok,
      //       ok ? undefined : { reason: "API_ERROR" },
      //     );

      //     if (ok) {
      //       actionSuccess++;
      //     } else {
      //       actionFailed++;
      //     }
      //   } catch (e: any) {
      //     await this.logs.actionRun(
      //       {
      //         batchId: _ctx.batchId,
      //         workflowRunId: _ctx.workflowRunId,
      //         workflowAccountRunId: _ctx.workflowAccountRunId,
      //       },
      //       String((ad as any).id),
      //       actionId,
      //       false,
      //       { reason: String(e?.message ?? e) },
      //     );
      //     actionFailed++;
      //   }
      // }
    }

    // Kết thúc account run
    const accountStatus =
      actionSuccess > 0
        ? WorkflowAccountRunStatus.COMPLETED
        : WorkflowAccountRunStatus.FAILED;

    await this.finishWorkflowAccountRunUseCase.execute(
      _ctx.workflowAccountRunId,
      accountStatus,
      { actionSuccess, actionFailed },
    );

    // Nếu tất cả account của workflow run đã xong → finalize workflow run
    await this.tryFinalizeWorkflowRunUseCase.execute(_ctx.workflowRunId);

    this.logger.debug(
      `Action summary accountRun=${_ctx.workflowAccountRunId}: ok=${actionSuccess}, fail=${actionFailed}`,
    );

    return { ok: true, actionSuccess, actionFailed };
  }
}
