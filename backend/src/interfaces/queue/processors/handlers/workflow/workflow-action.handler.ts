import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Job } from "bullmq";
import { JOBS } from "src/common/constants/queue.constants";
import { AdChannelsService } from "src/domains/channels/ad-channels.service";
import { WorkflowService } from "src/domains/workflow/workflow.service";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowActionJob } from "src/interfaces/queue/interfaces/workflow-jobs";

@Injectable()
export class WorkflowActionHandler implements IJobHandler<any> {
  private readonly logger = new Logger(WorkflowActionHandler.name);
  readonly key = JOBS.WORKFLOW_ACTION;

  constructor(
    private readonly flowProducer: FlowProducer,
    private readonly workflowService: WorkflowService,
    private readonly adChannelService: AdChannelsService,
  ) { }

  async handle(job: Job<WorkflowActionJob>) {
    const childrenValues = await job.getChildrenValues();

    this.logger.debug("values", childrenValues);

    return { ok: true, childrenValues };
  }
}
