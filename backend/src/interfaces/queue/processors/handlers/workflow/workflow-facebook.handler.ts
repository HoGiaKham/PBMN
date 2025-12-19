import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Job } from "bullmq";
import { GetAdsForWorkflowUseCase } from "src/domains/facebook-domain/facebook-ads/application/use-cases/get-ads-for-workflow.usecase";
import { WorkflowAccountRunStatus } from "src/domains/workflow-logs/application/enums/workflow-log.enums";
import { LogAdsFetchedUseCase } from "src/domains/workflow-logs/application/use-cases/log-ads-fetched.usecase";
import { FinishWorkflowAccountRunUseCase } from "src/domains/workflow-logs/application/use-cases/finish-workflow-account-run.usecase";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import {
  WorkflowActionJob,
  WorkflowFacebookJob,
  WorkflowValidateJob,
} from "../../../interfaces/workflow-jobs";

@Injectable()
export class WorkflowFacebookHandler
  implements IJobHandler<WorkflowFacebookJob>
{
  private readonly logger = new Logger(WorkflowFacebookHandler.name);
  readonly key = JOBS.WORKFLOW_FACEBOOK;

  constructor(
    private readonly flowProducer: FlowProducer,
    private readonly getAdsForWorkflowUseCase: GetAdsForWorkflowUseCase,
    private readonly logAdsFetchedUseCase: LogAdsFetchedUseCase,
    private readonly finishWorkflowAccountRunUseCase: FinishWorkflowAccountRunUseCase,
  ) {}

  async handle(job: Job<WorkflowFacebookJob>) {
    const { metadata, accessToken, providerChannelId, _ctx } = job.data;

    const fields = [
      metadata?.fields["adFields"],
      "name",
      "effective_status",
      "created_time",
      "adset{start_time}",
    ].join(",");

    this.logger.debug(fields);

    try {
      // 1) Fetch ads từ Facebook
      const ads = await this.getAdsForWorkflowUseCase.execute({
        accessToken,
        providerChannelId,
        fields,
        limit: 50,
      });

      // 2) LOG tất cả ads fetch
      await this.logAdsFetchedUseCase.execute(
        {
          batchId: _ctx.batchId,
          workflowRunId: _ctx.workflowRunId,
          workflowAccountRunId: _ctx.workflowAccountRunId,
        },
        (ads.data ?? []).map((ad: any) => ({
          adId: String(ad.id),
          data: ad,
        })),
      );

      // 3) Truyền tiếp xuống flow validate + action
      const payloadAction: WorkflowActionJob = {
        ...job.data,
      };
      const flow = await this.flowProducer.add({
        name: JOBS.WORKFLOW_ACTION,
        queueName: QUEUES.WORKFLOW,
        data: payloadAction,
        opts: {
          jobId: `${JOBS.WORKFLOW_ACTION}:${job.data.workflowId}:${job.data.accountId}:${job.data.channelId}`,
          removeOnComplete: true,
          removeOnFail: true,
        },
        children: (ads.data ?? []).map((ad: any) => {
          const payload: WorkflowValidateJob = { ...job.data, ad, _ctx };
          return {
            name: JOBS.WORKFLOW_VALIDATE,
            queueName: QUEUES.WORKFLOW,
            data: payload,
            opts: {
              jobId: `${JOBS.WORKFLOW_VALIDATE}:${job.data.workflowId}:${job.data.accountId}:${job.data.channelId}:${ad.id}`,
              removeOnComplete: true,
              removeOnFail: true,
            },
          };
        }),
      });

      return { ok: true, flow };
    } catch (e: any) {
      // Nếu fetch ads lỗi: mark account run FAILED
      await this.finishWorkflowAccountRunUseCase.execute(
        _ctx.workflowAccountRunId,
        WorkflowAccountRunStatus.FAILED,
        { error: String(e?.message ?? e) },
      );

      this.logger.error(
        `Fetch ads failed for accountRun=${_ctx.workflowAccountRunId}: ${e?.message ?? e}`,
      );
      throw e; // để BullMQ retry nếu cấu hình
    }
  }
}
