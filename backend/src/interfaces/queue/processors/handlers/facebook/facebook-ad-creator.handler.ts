import { HttpService } from "@nestjs/axios";
import { Injectable } from "@nestjs/common";
import { Job } from "bullmq";
import { FacebookAdsCreatorService } from "src/domains/marketing/facebook-ads-creator/facebook-ads-creator.service";
import { CreateFacebookAdDto } from "src/domains/marketing/facebook-ads/dto";
import { FacebookAdsService } from "src/domains/marketing/facebook-ads/facebook-ads.service";
import { CreateFacebookAdsetDto } from "src/domains/marketing/facebook-adsets/dto";
import { FacebookAdsetsService } from "src/domains/marketing/facebook-adsets/facebook-adsets.service";
import { CreateFacebookCampaignDto } from "src/domains/marketing/facebook-campaigns/dto";
import { FacebookCampaignsService } from "src/domains/marketing/facebook-campaigns/facebook-campaigns.service";
import { FacebookVideosService } from "src/domains/marketing/facebook-videos/facebook-videos.service";
import { AdCreatorJob } from "src/interfaces/queue/interfaces/facebook-jobs";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class FacebookAdCreatorHandler implements IJobHandler<AdCreatorJob> {
  readonly key = JOBS.AD_CREATOR;

  constructor(
    private readonly http: HttpService,
    private adsCreatorService: FacebookAdsCreatorService,
    private campaignService: FacebookCampaignsService,
    private adsetService: FacebookAdsetsService,
    private adService: FacebookAdsService,
    private videoService: FacebookVideosService,
  ) { }

  /**
   * Job handler
   */
  async handle(job: Job<AdCreatorJob>) {
    const {
      batchId,
      userId,
      media,
      accountId,
      adChannelId,
      providerAdChannelId,
      templateCampaign,
    } = job.data;

    const metadata: {
      jobId?: number;
      video?: any;
      campaign?: any;
      adset?: any;
      ad?: any;
    } = {};

    try {
      console.debug(`Bắt đầu xử lý JOB ${job.id}`);

      // Bước 1: Tạo Job log ban đầu
      const adJob = await this.adsCreatorService.createOrUpdateJob(undefined, {
        batchId,
        status: "running",
        payload: {},
      });

      metadata.jobId = adJob.id;

      // Bước 2: Upload video (nếu có)
      if (media?.url) {
        metadata.video = await this.runStep(
          adJob.id,
          "UPLOAD_ASSET",
          async () => {
            return this.videoService.uploadVideo(userId, {
              accountId,
              providerAdChannelId,
              url: media.url,
            });
            // return { id: "758114120456281" };
          },
          {
            start: "Đang tải video lên Facebook",
            success: "Upload video thành công",
            error: "Upload video thất bại",
          },
        );
      }
      console.debug(
        {
          ...templateCampaign.config.campaign,
          name: `Test Campaign ${job.id}`,
          special_ad_categories: [],
        },
        { depth: null },
      );
      // Bước 3: Tạo campaign
      metadata.campaign = await this.runStep(
        adJob.id,
        "CREATE_CAMPAIGN",
        async () => {
          return this.campaignService.createCampaign(userId, {
            accountId,
            adChannelId,
            providerAdChannelId,
            payload: {
              ...templateCampaign.config.campaign,
              name: `Test Campaign ${job.id}`,
              special_ad_categories: [],
            },
          } satisfies CreateFacebookCampaignDto);
        },
        {
          start: "Đang tạo chiến dịch",
          success: "Tạo chiến dịch thành công",
          error: "Tạo chiến dịch thất bại",
        },
      );
      console.debug(
        {
          ...templateCampaign.config.adset,
          name: `Test Adset ${job.id}`,
          campaign_id: metadata.campaign.id,
        },
        { depth: null },
      );
      // Bước 4: Tạo adset1
      metadata.adset = await this.runStep(
        adJob.id,
        "CREATE_ADSET",
        async () => {
          return this.adsetService.createAdset(userId, {
            accountId,
            adChannelId,
            providerAdChannelId,
            payload: {
              ...templateCampaign.config.adset,
              name: `Test Adset ${job.id}`,
              campaign_id: metadata.campaign.id,
            },
          } satisfies CreateFacebookAdsetDto);
        },
        {
          start: "Đang tạo nhóm quảng cáo",
          success: "Tạo nhóm quảng cáo thành công",
          error: "Tạo nhóm quảng cáo thất bại",
        },
      );

      // Bước 5: Tạo ad
      metadata.ad = await this.runStep(
        adJob.id,
        "CREATE_AD",
        async () => {
          return this.adService.createAd(userId, {
            accountId,
            adChannelId,
            providerAdChannelId,
            payload: {
              ...templateCampaign.config.ad,
              name: `Test Ad ${job.id}`,
              adset_id: metadata.adset.id,
              creative: {
                object_story_spec: {
                  page_id: "761133633748494",
                  video_data: {
                    video_id: metadata.video?.id,
                    image_url:
                      "https://scontent.fsgn4-1.fna.fbcdn.net/v/t15.13418-10/539858047_1295299865519886_4232816764145405387_n.jpg?stp=dst-jpg_s228x119_tt6&_nc_cat=101&ccb=1-7&_nc_sid=61326a&_nc_eui2=AeEHAK4_-0l8m7dMgEc_SBkrofbxBTdW1xOh9vEFN1bXE2w4V-vSuIjeGqz8UOcBA6BN7ghKT-9gxkoU-iWly6L9&_nc_ohc=olM4iabRsTYQ7kNvwF12ax0&_nc_oc=AdlbARv6aZhQY8u_xXiJoDN6zayYBCPmTk1rIVtJHaM1MyzwVq5l4gBRZJdqNATAek4&_nc_zt=23&_nc_ht=scontent.fsgn4-1.fna&edm=AM_bLsMEAAAA&_nc_gid=HnKT8QDXTpG8ZHldRXw0NA&oh=00_AfaiCYt5s-r3HPVYvMxDUHn0wXTGZ_V5UQNYlVFgw1zg-A&oe=68CF0404",
                    link_description: "",
                    message: "",
                    title: "",
                    call_to_action: {
                      type: "MESSAGE_PAGE",
                      value: { app_destination: "MESSENGER" },
                    },
                  },
                },
              },
            },
          } satisfies CreateFacebookAdDto);
        },
        {
          start: "Đang tạo quảng cáo",
          success: "Tạo quảng cáo thành công",
          error: "Tạo quảng cáo thất bại",
        },
      );
      // Bước cuối: cập nhật job thành công
      await this.adsCreatorService.createOrUpdateJob(adJob.id, {
        batchId,
        status: "succeeded",
      });

      console.debug(`Kết thúc xử lý JOB ${job.id}`);
      return { ok: true, meta: metadata };
    } catch (error: any) {
      console.error("Job error:", error);

      if (metadata.jobId) {
        await this.adsCreatorService.createOrUpdateJob(metadata.jobId, {
          batchId,
          status: "failed",
          errorMessage: error.message,
        });
      }

      return { ok: false, error: error.message };
    }
  }

  private async runStep<T>(
    jobId: number,
    step: string,
    fn: () => Promise<T>,
    messages?: {
      start?: string;
      success?: string;
      error?: string;
    },
  ): Promise<T> {
    const startMsg = messages?.start || `Bắt đầu ${step}`;
    const successMsg = messages?.success || `${step} thành công`;
    const errorMsg = messages?.error || `${step} thất bại`;

    try {
      await this.adsCreatorService.appendJobsLogs(jobId, [
        { step, message: startMsg, status: "info" },
      ]);

      const result = await fn();

      await this.adsCreatorService.appendJobsLogs(jobId, [
        { step, message: successMsg, status: "success", meta: result },
      ]);

      return result;
    } catch (err: any) {
      await this.adsCreatorService.appendJobsLogs(jobId, [
        { step, message: `${errorMsg}: ${err.message}`, status: "error" },
      ]);
      throw err;
    }
  }
}
