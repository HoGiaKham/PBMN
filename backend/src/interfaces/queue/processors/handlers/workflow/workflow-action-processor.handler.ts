import { Job } from "bullmq";
import { WorkflowLogsService } from "src/domains/workflow-logs/workflow-logs.service";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { WorkflowActionProcessJob } from "src/interfaces/queue/interfaces/workflow-jobs";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { ActionExecutorRegistry } from "./workflow-actions/action-executor.registry";
import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class WorkflowActionProcessorHandler
  implements IJobHandler<WorkflowActionProcessJob>
{
  private readonly logger = new Logger(WorkflowActionProcessorHandler.name);
  readonly key = JOBS.WORKFLOW_ACTION_PROCESSOR;

  constructor(
    private readonly logs: WorkflowLogsService,
    private readonly executorRegistry: ActionExecutorRegistry,
  ) {}

  async handle(job: Job<WorkflowActionProcessJob>) {
    const { actionType, adSet, metadata } = job.data;

    // lấy executor từ registry
    const executor = this.executorRegistry.get(actionType);
    if (!executor) {
      this.logger.error(`❌ No executor found for actionType=${actionType}`);
      return { ok: false, reason: "NO_EXECUTOR" };
    }

    this.logger.debug(
      `🚀 Start executing actionType=${actionType} with ${adSet.length} ads`,
    );

    const { success, failed } = await executor.execute(adSet, {
      currentNodeId: job.data.currentNodeId,
      accountId: job.data.accountId,
      channelId: job.data.channelId,
      providerChannelId: job.data.providerChannelId,
      accessToken: job.data.accessToken,
      config: metadata.facebookAdsConfig,
    });

    return { ok: true, success, failed };
  }
}
