import { Inject, Injectable, Logger } from "@nestjs/common";
import { FlowProducer, Job } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { IFacebookAdsProvider } from "src/domains/marketing/facebook-automation/facebook-ads-provider";
import { CacheService } from "src/infrastructure/cache/cache.service";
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
  ) {}

  async handle(job: Job<WorkflowFacebookJob>) {
    const { metadata, accessToken, providerChannelId, currentNodeId } =
      job.data;

    const fields = [metadata?.fields, "effective_status"].join(",");

    // Lấy dữ liệu quảng cáo trong tài khoản hiện tại
    const ads = await this.facebookAdsProvider.getAds(
      accessToken,
      providerChannelId,
      fields,
      20,
    );

    // Truyền vào flow action vì mỗi validate đều kết thúc với 1 action
    // Nếu không kết thúc với action thì xem như thất
    const flow = await this.flowProducer.add({
      name: JOBS.WORKFLOW_ACTION,
      queueName: QUEUES.WORKFLOW,
      data: { currentNodeId, metadata },
      children: ads.data.map((ad) => {
        const payload: WorkflowValidateJob = { ...job.data, ad };

        return {
          name: JOBS.WORKFLOW_VALIDATE,
          queueName: QUEUES.WORKFLOW,
          data: payload,
        };
      }),
    });

    return { ok: true, flow };
  }
}
