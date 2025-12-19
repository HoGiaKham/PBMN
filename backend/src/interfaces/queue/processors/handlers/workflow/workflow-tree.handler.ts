import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Job } from "bullmq";
import { GetAdChannelsForAutomationUseCase } from "src/domains/channels/application/use-cases/get-ad-channels-for-automation.usecase";
import { StartWorkflowAccountRunUseCase } from "src/domains/workflow-logs/application/use-cases/start-workflow-account-run.usecase";
import { FinishWorkflowAccountRunUseCase } from "src/domains/workflow-logs/application/use-cases/finish-workflow-account-run.usecase";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import {
  WorkflowFacebookJob,
  WorkflowTreeJob,
} from "../../../interfaces/workflow-jobs";
import { WorkflowAccountRunStatus } from "src/domains/workflow-logs/application/enums/workflow-log.enums";

@Injectable()
export class WorkflowTreeHandler implements IJobHandler<WorkflowTreeJob> {
  private readonly logger = new Logger(WorkflowTreeHandler.name);
  readonly key = JOBS.WORKFLOW_TREE;
  constructor(
    private readonly workflowProducer: WorkflowProducer,
    private readonly flowProducer: FlowProducer,
    private readonly getAdChannelsForAutomationUseCase: GetAdChannelsForAutomationUseCase,
    private readonly startWorkflowAccountRunUseCase: StartWorkflowAccountRunUseCase,
    private readonly finishWorkflowAccountRunUseCase: FinishWorkflowAccountRunUseCase,
  ) {}

  async handle(job: Job<WorkflowTreeJob>) {
    const { metadata, _ctx, workflowId } = job.data;

    if (!metadata?.nodes || !_ctx?.batchId || !_ctx?.workflowRunId) {
      this.logger.warn("Missing metadata or _ctx");
      return { ok: false, reason: "Missing metadata/_ctx" };
    }

    const node: any = Object.values(metadata.nodes)[0];
    if (!node?.id) return { ok: false, reason: "No root node id" };

    // Lấy danh sách tài khoản chạy quảng cáo theo workflowId
    const adChannels = await this.getAdChannelsForAutomationUseCase.execute({
      workflowId,
      isActive: true,
    });

    // Thứ này cần điều chỉnh lại
    // Hiện tại nhiều tài khoản nội bộ có thể đăng nhập vào cùng 1 tài khoản Facebook
    const validAccounts = adChannels.filter(
      (ch) => ch.accountAdChannels[0]?.accessToken,
    );
    if (!validAccounts.length) {
      this.logger.warn("No valid accounts found.");
      return { ok: false, reason: "No valid accounts" };
    }

    const results = await Promise.all(
      validAccounts.map(async (accChannel) => {
        const acc = accChannel.accountAdChannels[0];

        // 1) Bắt đầu ghi logs workflow account
        const accRun = await this.startWorkflowAccountRunUseCase.execute(
          _ctx.batchId,
          _ctx.workflowRunId,
          "facebook",
          String(accChannel.adProviderId),
          { accountId: acc.id, channelId: accChannel.id },
        );

        try {
          // 2) Chuyển từng account vào 1 job riêng (cùng 1 queue có concurrency)
          // Chuyển sang workflow facebook handler xử lý
          const payload: WorkflowFacebookJob = {
            accountId: acc.id,
            channelId: accChannel.id,
            providerChannelId: accChannel.adProviderId,
            accessToken: acc.accessToken as string,
            currentNodeId: node.id,
            metadata,
            workflowId,
            _ctx: {
              batchId: _ctx.batchId,
              workflowRunId: _ctx.workflowRunId,
              workflowAccountRunId: accRun.id,
            },
          };
          await this.workflowProducer.enqueueFacebook(payload);

          return { ok: true, workflowAccountRunId: accRun.id };
        } catch (e: any) {
          // Log fail: mark account run FAILED
          await this.finishWorkflowAccountRunUseCase.execute(
            accRun.id,
            WorkflowAccountRunStatus.FAILED,
            { error: String(e?.message ?? e) },
          );
          this.logger.error(
            `Enqueue facebook failed for accountRun=${accRun.id}: ${e?.message ?? e}`,
          );
          return {
            ok: false,
            workflowAccountRunId: accRun.id,
            error: String(e?.message ?? e),
          };
        }
      }),
    );

    const okCount = results.filter((r) => r.ok).length;
    const failCount = results.length - okCount;

    this.logger.log(`Enqueued ${okCount} facebook jobs, ${failCount} failed`);
    return { ok: true, enqueued: okCount, failed: failCount };
  }
}
