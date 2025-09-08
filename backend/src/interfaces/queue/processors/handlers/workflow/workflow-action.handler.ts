import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Job } from "bullmq";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { AdChannelsService } from "src/domains/channels/ad-channels.service";
import { WorkflowService } from "src/domains/workflow/workflow.service";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowActionJob } from "src/interfaces/queue/interfaces/workflow-jobs";
import { FacebookAd } from "src/domains/facebook/types";

@Injectable()
export class WorkflowActionHandler implements IJobHandler<WorkflowActionJob> {
  private readonly logger = new Logger(WorkflowActionHandler.name);
  readonly key = JOBS.WORKFLOW_ACTION;

  constructor(
    private readonly flowProducer: FlowProducer,
    private readonly workflowService: WorkflowService,
    private readonly adChannelService: AdChannelsService,
  ) {}

  async handle(job: Job<WorkflowActionJob>) {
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

    // Chuyển về array dễ dùng
    const result = Array.from(actionMap.entries()).map(([actionId, adSet]) => ({
      actionId,
      ads: Array.from(adSet),
    }));

    this.logger.debug("values", result);

    return { ok: true, childrenValues };
  }
}
