import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { randomInt } from "src/common/helper/random";
import { FacebookAdsCreatorService } from "src/domains/facebook-domain/facebook-ads-creator/facebook-ads-creator.service";
import { CreateFacebookAdDto } from "src/domains/facebook-domain/facebook-ads/dto";
import { FacebookAdsService } from "src/domains/facebook-domain/facebook-ads/facebook-ads.service";
import { CreateFacebookAdsetDto } from "src/domains/facebook-domain/facebook-adsets/dto";
import { FacebookAdsetsService } from "src/domains/facebook-domain/facebook-adsets/facebook-adsets.service";
import { CreateFacebookCampaignDto } from "src/domains/facebook-domain/facebook-campaigns/dto";
import { FacebookCampaignsService } from "src/domains/facebook-domain/facebook-campaigns/facebook-campaigns.service";
import { FacebookImagesService } from "src/domains/facebook-domain/facebook-images/facebook-images.service";
import { FacebookVideosService } from "src/domains/facebook-domain/facebook-videos/facebook-videos.service";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { AdCreatorJob } from "src/interfaces/queue/interfaces/facebook-jobs";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class FacebookAdCreatorHandler implements IJobHandler<AdCreatorJob> {
  private readonly logger = new Logger(FacebookAdCreatorHandler.name);

  readonly key = JOBS.AD_CREATOR;

  constructor(
    private readonly notificationService: NotificationService,
    private adsCreatorService: FacebookAdsCreatorService,
    private campaignService: FacebookCampaignsService,
    private adsetService: FacebookAdsetsService,
    private adService: FacebookAdsService,
    private videoService: FacebookVideosService,
    private imageService: FacebookImagesService,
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
      globalConfig,
      useGlobal,
      title,
      message,
      linkDescription,
      timeStart,
    } = job.data;

    const {
      templateCampaign,
      pageWelcomeMessage,
      enableRandomAge,
      enableRandomBudget,
      genders,
      devicePlatform,
    } = globalConfig;

    const metadata: {
      jobId: number;
      video?: any;
      image?: any;
      campaign?: any;
      adset?: any;
      ad?: any;
    } = {
      jobId,
    };

    try {
      this.logger.debug(`Bắt đầu xử lý JOB ${job.id}`);

      await this.adsCreatorService.createOrUpdateJob(metadata.jobId, {
        batchId,
        status: "running",
      });

      metadata.video = {
        id: media.id,
        url: media.url,
      };

      // Bước 2: Upload video (nếu có)
      // metadata.video = await this.runStep(
      //   metadata.jobId,
      //   "UPLOAD_VIDEO",
      //   async () => {
      //     // return {
      //     //   id: "758114120456281",
      //     //   picture:
      //     //     "https://ads.phanbonmiennam.net/uploads/1/2025/09/17/1758097186236-2dd75ff1-f7ee-4265-b069-66e0bae308f0.jpg",
      //     // };
      //     return this.videoService.uploadVideo(userId, {
      //       accountId,
      //       adChannelId,
      //       providerAdChannelId,
      //       url: media.url,
      //     });
      //   },
      //   {
      //     start: "Upload video lên Facebook",
      //     success: "Upload video lên Facebook thành công",
      //     error: "Upload video lên Facebook thất bại",
      //   },
      // );

      if (image?.url) {
        const response = await this.runStep(
          metadata.jobId,
          "UPLOAD_IMAGE",
          async () => {
            return this.imageService.uploadImage(userId, {
              accountId,
              adChannelId,
              providerAdChannelId,
              // url: "https://ads.phanbonmiennam.net/uploads/1/2025/09/17/1758097186236-2dd75ff1-f7ee-4265-b069-66e0bae308f0.jpg",
              url: image.url!,
            });
          },
          {
            start: "Upload hình ảnh lên Facebook",
            success: "Upload hình ảnh lên Facebook thành công",
            error: "Upload hình ảnh lên Facebook thất bại",
          },
        );
        metadata.image = response?.images?.bytes?.hash;
      }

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
          start: "Tạo chiến dịch",
          success: "Tạo chiến dịch thành công",
          error: "Tạo chiến dịch thất bại",
        },
      );

      // Bước 4: Tạo adset1
      metadata.adset = await this.runStep(
        metadata.jobId,
        "CREATE_ADSET",
        async () => {
          const adsetPayload: CreateFacebookAdsetDto["payload"] = {
            ...templateCampaign.config.adset,
            name: `Nhóm quảng cáo - ${batchId} - ${jobId}`,
            promoted_object: {
              page_id: globalConfig.pageId,
            },
            campaign_id: metadata.campaign.id,
            targeting: {
              ...templateCampaign.config.adset?.targeting,
              ...(genders && genders.length > 0 ? { genders } : {}),
              device_platforms: devicePlatform ? [devicePlatform] : [],
            },
            start_time: useGlobal ? globalConfig.timeStart : timeStart,
          };

          if (
            enableRandomAge &&
            globalConfig.ageMinFrom &&
            globalConfig.ageMinTo &&
            globalConfig.ageMaxFrom &&
            globalConfig.ageMaxTo
          ) {
            const minAge = randomInt(
              globalConfig.ageMinFrom,
              globalConfig.ageMinTo,
            );
            const maxAge = randomInt(
              globalConfig.ageMaxFrom ?? minAge,
              globalConfig.ageMaxTo,
            );

            adsetPayload.targeting = {
              ...adsetPayload.targeting,
              age_min: minAge,
              age_max: maxAge,
            };
          }
          if (
            enableRandomBudget &&
            globalConfig.budgetFrom &&
            globalConfig.budgetTo
          ) {
            const budget = randomInt(
              globalConfig.budgetFrom,
              globalConfig.budgetTo,
            );

            adsetPayload.daily_budget = budget.toString();
          }

          return this.adsetService.createAdset(userId, {
            accountId,
            adChannelId,
            providerAdChannelId,
            payload: adsetPayload,
          } satisfies CreateFacebookAdsetDto);
        },
        {
          start: "Tạo nhóm quảng cáo",
          success: "Tạo nhóm quảng cáo thành công",
          error: "Tạo nhóm quảng cáo thất bại",
        },
      );

      console.log(metadata.image);

      const imagePayload = metadata.image
        ? { image_url: metadata.image }
        : { image_url: media.image };

      const welcomeMessagePayload = pageWelcomeMessage?.config
        ? { page_welcome_message: JSON.stringify(pageWelcomeMessage.config) }
        : {};

      const creativeFields = useGlobal
        ? {
            link_description: globalConfig.linkDescription,
            message: globalConfig.message,
            title: globalConfig.title,
          }
        : {
            link_description: linkDescription,
            message,
            title,
          };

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
                  page_id: globalConfig.pageId,
                  video_data: {
                    video_id: metadata.video?.id,
                    call_to_action: {
                      type: "MESSAGE_PAGE",
                      value: { app_destination: "MESSENGER" },
                    },
                    ...creativeFields,
                    ...imagePayload,
                    ...welcomeMessagePayload,
                  },
                },
              },
            },
          } satisfies CreateFacebookAdDto);
        },
        {
          start: "Tạo quảng cáo",
          success: "Tạo quảng cáo thành công",
          error: "Tạo quảng cáo thất bại",
        },
      );

      // Bước cuối: cập nhật job thành công
      await this.adsCreatorService.createOrUpdateJob(metadata.jobId, {
        batchId,
        status: "succeeded",
      });

      await this.notificationService.notifyUser(userId, {
        status: NotificationStatus.SUCCESS,
        type: NotificationType.SUCCESS,
        title: "Tạo quảng cáo thành công",
        content: `"Quảng cáo - ${batchId} - ${jobId}" được khởi tạo thành công`,
      });

      console.debug(`Kết thúc xử lý JOB ${job.id}`);
      return { ok: true, meta: metadata };
    } catch (error: any) {
      console.error("Job error:", error);

      await this.notificationService.notifyUser(userId, {
        status: NotificationStatus.FAILED,
        type: NotificationType.ERROR,
        title: "Tạo quảng cáo thất bại",
        content: `Tạo quảng cáo ${batchId} - ${jobId} thất bại. Hãy kiểm tra lại Lịch sử tạo quảng cáo`,
      });

      if (metadata.jobId) {
        await this.adsCreatorService.createOrUpdateJob(metadata.jobId, {
          batchId,
          status: "failed",
          errorMessage: error.message,
          payload: metadata,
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
