import { Inject, Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Job } from "bullmq";
import { IFacebookAdsProvider } from "src/domains/marketing/facebook-automation/facebook-ads-provider";
import { WorkflowAccountRunStatus } from "src/domains/workflow-logs/types/enums/workflow-log.enums";
import { WorkflowLogsService } from "src/domains/workflow-logs/workflow-logs.service";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import {
  WorkflowFacebookJob,
  WorkflowValidateJob,
} from "../../../interfaces/workflow-jobs";
import { WorkflowProducer } from "../../../producers/workflow.producer";

@Injectable()
export class WorkflowFacebookHandler
  implements IJobHandler<WorkflowFacebookJob>
{
  private readonly logger = new Logger(WorkflowFacebookHandler.name);
  readonly key = JOBS.WORKFLOW_FACEBOOK;

  constructor(
    private readonly flowProducer: FlowProducer,
    private readonly workflowProducer: WorkflowProducer,
    private readonly cacheService: CacheService,
    @Inject("IFacebookAdsProvider")
    private readonly facebookAdsProvider: IFacebookAdsProvider,
    private readonly logs: WorkflowLogsService, // 👈 inject service logs
  ) {}

  async handle(job: Job<WorkflowFacebookJob>) {
    const { metadata, accessToken, providerChannelId, currentNodeId, _ctx } =
      job.data;

    const fields = [metadata?.fields, "effective_status"].join(",");

    try {
      // 1) Fetch ads từ Facebook
      const ads = await this.facebookAdsProvider.getAds(
        accessToken,
        providerChannelId,
        fields,
        20,
      );

      // 2) LOG tất cả ads fetch
      await this.logs.adsFetched(
        {
          batchId: _ctx.batchId,
          workflowRunId: _ctx.workflowRunId,
          workflowAccountRunId: _ctx.workflowAccountRunId,
        },
        (ads.data ?? []).map((ad: any) => ({
          adId: String(ad.id),
          data: {
            name: ad.name,
            status: ad.effective_status,
          },
        })),
      );

      // 3) Truyền tiếp xuống flow validate + action
      const flow = await this.flowProducer.add({
        name: JOBS.WORKFLOW_ACTION,
        queueName: QUEUES.WORKFLOW,
        data: { currentNodeId, metadata, _ctx },
        children: (ads.data ?? []).map((ad: any) => {
          const payload: WorkflowValidateJob = { ...job.data, ad, _ctx };
          return {
            name: JOBS.WORKFLOW_VALIDATE,
            queueName: QUEUES.WORKFLOW,
            data: payload,
          };
        }),
      });

      return { ok: true, flow };
    } catch (e: any) {
      // 🔴 Nếu fetch ads lỗi: mark account run FAILED
      await this.logs.finishWorkflowAccountRun(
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
