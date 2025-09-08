import { Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Job } from "bullmq";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { AdChannelsService } from "src/domains/channels/ad-channels.service";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import {
  WorkflowFacebookJob,
  WorkflowTreeJob,
} from "../../../interfaces/workflow-jobs";

@Injectable()
export class WorkflowTreeHandler implements IJobHandler<WorkflowTreeJob> {
  private readonly logger = new Logger(WorkflowTreeHandler.name);
  readonly key = JOBS.WORKFLOW_TREE;

  constructor(
    private readonly workflowProducer: WorkflowProducer,
    private readonly flowProducer: FlowProducer,
    private readonly adChannelService: AdChannelsService,
  ) {}

  // Mục đích chính để xử lý Root Node
  // Có thể if else Root node sau đó push root node cho Facebook hoặc ...
  //
  async handle(job: Job<WorkflowTreeJob>) {
    const { metadata } = job.data;
    if (!metadata.nodes) return { ok: false };

    const node: any = Object.values(metadata.nodes)[0];

    if (!node?.id) return { ok: false };

    const adChannels = await this.adChannelService.getAllForAutomation(true);

    const validAccounts = adChannels.filter(
      (ch) => ch.accountAdChannels[0]?.accessToken && ch.id === 6,
    );

    if (!validAccounts.length) {
      this.logger.warn("No valid accounts found.");
      return { ok: false, reason: "No valid accounts" };
    }

    const flows = await Promise.all(
      validAccounts.map(async (accChannel) => {
        const acc = accChannel.accountAdChannels[0];

        const payload: WorkflowFacebookJob = {
          accountId: acc.id,
          channelId: accChannel.id,
          providerChannelId: accChannel.adProviderId,
          accessToken: acc.accessToken as string,
          currentNodeId: node.id,
          metadata,
        };

        const flow = await this.workflowProducer.enqueueFacebook(payload);

        return flow;
      }),
    );

    this.logger.log(`Enqueued ${flows.length} facebook jobs`);

    return { ok: true, accountCounts: validAccounts.length };
  }
}
