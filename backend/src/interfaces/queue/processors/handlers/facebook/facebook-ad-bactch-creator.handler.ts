import { Injectable } from "@nestjs/common";
import { Job } from "bullmq";
import { BatchStatus } from "src/domains/facebook-domain/facebook-ads-creator/entities/ad-batch.entity";
import { FacebookAdsCreatorService } from "src/domains/facebook-domain/facebook-ads-creator/facebook-ads-creator.service";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class FacebookAdBatchCreatorHandler implements IJobHandler<any> {
  readonly key = JOBS.AD_BATCH_CREATOR;

  constructor(private adsCreatorService: FacebookAdsCreatorService) {}

  /**
   * Job handler
   */
  async handle(job: Job<any>) {
    const childrenValues = await job.getChildrenValues();
    const results = Object.values(childrenValues) as Array<{ ok: boolean }>;

    const done = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok).length;

    const status: BatchStatus =
      failed === 0 ? "succeeded" : done === 0 ? "failed" : "partial_failed";

    const batch = await this.adsCreatorService.updateBatch(job.data.batchId, {
      status,
      done,
      failed,
    });

    return { ok: true, batch };
  }
}
