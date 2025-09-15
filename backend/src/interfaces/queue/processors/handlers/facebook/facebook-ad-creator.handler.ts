import { HttpService } from "@nestjs/axios";
import { Injectable } from "@nestjs/common";
import { Job } from "bullmq";
import { FacebookVideosService } from "src/domains/marketing/facebook-videos/facebook-videos.service";
import { AdCreatorJob } from "src/interfaces/queue/interfaces/facebook-jobs";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class FacebookAdCreatorHandler implements IJobHandler<AdCreatorJob> {
  readonly key = JOBS.AD_CREATOR;
  constructor(
    private readonly http: HttpService,
    private facebookVideoService: FacebookVideosService,
  ) {}

  async handle(job: Job<AdCreatorJob>) {
    const {
      userId,
      media,
      accountId,
      providerAccountId,
      providerAdChannelId,
      adChannelId,
    } = job.data;
    const metadata = {};

    // Bước 1 upload media sang Facebok
    if (media?.url) {
      const resp = await this.facebookVideoService.uploadVideo(userId, {
        accountId: accountId,
        providerAdChannelId: providerAdChannelId,
        url: media?.url,
      });
      console.log(resp);
    }

    return {
      ok: true,
    };
  }
}
