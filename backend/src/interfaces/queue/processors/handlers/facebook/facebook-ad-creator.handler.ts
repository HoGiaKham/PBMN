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
  ) {}

  /**
   * Job handler
   */
  async handle(job: Job<AdCreatorJob>) {
    const {
      jobId,
      batchId,
      userId,
      media,
      image,
      accountId,
      adChannelId,
      providerAdChannelId,
      templateCampaign,
    } = job.data;

    const metadata: {
      jobId: number;
      video?: any;
      campaign?: any;
      adset?: any;
      ad?: any;
    } = {
      jobId,
    };

    try {
      console.debug(`Bắt đầu xử lý JOB ${job.id}`);

      // Bước 2: Upload video (nếu có)
      metadata.video = await this.runStep(
        metadata.jobId,
        "UPLOAD_ASSET",
        async () => {
          // return {
          //   id: "758114120456281",
          //   picture:
          //     "https://ads.phanbonmiennam.net/uploads/1/2025/09/17/1758097186236-2dd75ff1-f7ee-4265-b069-66e0bae308f0.jpg",
          // };
          return this.videoService.uploadVideo(userId, {
            accountId,
            providerAdChannelId,
            url: media.url,
          });
        },
        {
          start: "Đang tải video lên Facebook",
          success: "Upload video thành công",
          error: "Upload video thất bại",
        },
      );

      // Bước 3: Tạo campaign
      metadata.campaign = await this.runStep(
        metadata.jobId,
        "CREATE_CAMPAIGN",
        async () => {
          return this.campaignService.createCampaign(userId, {
            accountId,
            adChannelId,
            providerAdChannelId,
            payload: {
              ...templateCampaign.config.campaign,
              name: `Chiến dịch - ${batchId} - ${jobId}`,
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

      // Bước 4: Tạo adset1
      metadata.adset = await this.runStep(
        metadata.jobId,
        "CREATE_ADSET",
        async () => {
          return this.adsetService.createAdset(userId, {
            accountId,
            adChannelId,
            providerAdChannelId,
            payload: {
              ...templateCampaign.config.adset,
              name: `Nhóm quảng cáo - ${batchId} - ${jobId}`,
              promoted_object: {
                page_id: "761133633748494",
              },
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
        metadata.jobId,
        "CREATE_AD",
        async () => {
          return this.adService.createAd(userId, {
            accountId,
            adChannelId,
            providerAdChannelId,
            payload: {
              ...templateCampaign.config.ad,
              name: `Quảng cáo - ${batchId} - ${jobId}`,
              adset_id: metadata.adset.id,
              creative: {
                object_story_spec: {
                  page_id: "761133633748494",
                  video_data: {
                    video_id: metadata.video?.id,
                    image_url: image?.url || metadata.video?.picture,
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
      await this.adsCreatorService.createOrUpdateJob(metadata.jobId, {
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
