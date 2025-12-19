import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { randomInt } from "src/common/helper/random";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { NotifyAllUseCase } from "src/domains/notifications/application/use-cases/notify-all.usecase";
import { FacebookAdsConfig } from "src/domains/workflow/application/dto";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import {
  FACEBOOK_ADS_FIELDS_DETAILED,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { FacebookAdsetDto } from "../facebook/dto";
import {
  AdsetStatus,
  AdStatus,
  CampaignStatus,
  FacebookAd,
  FacebookResponse,
} from "../facebook/types";
import { AdActionLogService } from "./ad-action-log.service";
import {
  AdActionStatus,
  AdActionType,
  AdEntityType,
} from "./types/enums/ad-action-log.enum";
import { PatternConfig, ScalePattern } from "./types/pattern-scale.type";

@Injectable()
export class FacebookAdScaleService {
  private readonly logger = new Logger(FacebookAdScaleService.name);

  private readonly patterns: Record<number, PatternConfig[]> = {
    1: [
      {
        name: "1-1-1",
        structure: [
          { adsets: [{ ads: [0] }] }, // 1 campaign, 1 adset, 1 ad
        ],
      },
      {
        name: "1-2-1",
        structure: [
          { adsets: [{ ads: [0] }, { ads: [0] }] }, // 1 campaign, 2 adset, mỗi adset 1 ad
        ],
      },
      {
        name: "1-1-2",
        structure: [
          { adsets: [{ ads: [0, 0] }] }, // 1 campaign, 1 adset, 2 ad (cùng id)
        ],
      },
    ],
    2: [
      {
        name: "1-1-2",
        structure: [{ adsets: [{ ads: [0, 1] }] }],
      },
      {
        name: "1-2-2",
        structure: [{ adsets: [{ ads: [0, 1] }, { ads: [0, 1] }] }],
      },
      {
        name: "1-3-2",
        structure: [{ adsets: [{ ads: [0, 1] }, { ads: [1] }, { ads: [0] }] }],
      },
      {
        name: "2-1-2",
        structure: [
          { adsets: [{ ads: [0, 1] }] },
          { adsets: [{ ads: [0, 1] }] },
        ],
      },
      {
        name: "3-1-2",
        structure: [
          { adsets: [{ ads: [0, 1] }] },
          { adsets: [{ ads: [0, 1] }] },
          { adsets: [{ ads: [0, 1] }] },
        ],
      },
    ],
    3: [
      {
        name: "1-2-3",
        structure: [{ adsets: [{ ads: [0, 1, 2] }, { ads: [0, 1, 2] }] }],
      },
      {
        name: "1-3-2",
        structure: [
          { adsets: [{ ads: [0, 1] }, { ads: [1, 2] }, { ads: [0, 2] }] },
        ],
      },
      {
        name: "3-1-3",
        structure: [
          { adsets: [{ ads: [0, 1, 2] }] },
          { adsets: [{ ads: [0, 1, 2] }] },
          { adsets: [{ ads: [0, 1, 2] }] },
        ],
      },
    ],
    4: [
      {
        name: "1-2-2",
        structure: [{ adsets: [{ ads: [0, 1] }, { ads: [2, 3] }] }],
      },
      {
        name: "1-4-2",
        structure: [
          {
            adsets: [
              { ads: [0, 1] },
              { ads: [1, 2] },
              { ads: [2, 3] },
              { ads: [0, 3] },
            ],
          },
        ],
      },
      {
        name: "4-1-1",
        structure: [
          { adsets: [{ ads: [0] }] },
          { adsets: [{ ads: [1] }] },
          { adsets: [{ ads: [2] }] },
          { adsets: [{ ads: [3] }] },
        ],
      },
    ],
  };

  constructor(
    private readonly notifyUserUseCase: NotifyUserUseCase,
    private readonly notifyAllUseCase: NotifyAllUseCase,
    private readonly notificationGateway: NotificationGateway,
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly adActionLogService: AdActionLogService,
  ) {}

  private pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  assignPatterns(ids: string[]): ScalePattern[] {
    const n = ids.length;

    if (n <= 4) {
      const candidates = this.patterns[n];
      if (!candidates) {
        throw new Error(`Chưa có pattern cho ${n} ads`);
      }

      const pattern = this.pickRandom(candidates);
      return [
        {
          size: n,
          ids,
          pattern: pattern.name,
        },
      ];
    }

    if (n === 5) {
      return this.assignPatternsForChunks([2, 3], ids);
    }
    if (n === 6) {
      return this.assignPatternsForChunks([3, 3], ids);
    }

    const chunks: number[] = [];
    const full = Math.floor(n / 6);
    const remainder = n % 6;

    for (let i = 0; i < full; i++) chunks.push(6);

    if (remainder > 0) {
      if (remainder === 5) chunks.push(2, 3);
      else if (remainder === 6) chunks.push(3, 3);
      else chunks.push(remainder);
    }

    return this.assignPatternsForChunks(chunks, ids);
  }

  /**
   * Helper: chia ids thành các block và trả về ScalePattern[]
   */
  private assignPatternsForChunks(
    chunks: number[],
    ids: string[],
  ): ScalePattern[] {
    let start = 0;
    const results: ScalePattern[] = [];

    chunks.forEach((size) => {
      const subset = ids.slice(start, start + size);

      const candidates = this.patterns[size];
      if (!candidates) {
        throw new Error(`Chưa có pattern cho ${size} ads`);
      }

      const pattern = this.pickRandom(candidates);

      results.push({
        size,
        ids: subset,
        pattern: pattern.name,
      });

      start += size;
    });

    return results;
  }

  buildGroupKey(ad: FacebookAd): string {
    const pageId =
      ad.creative?.object_story_spec?.page_id ||
      ad.adset?.promoted_object?.page_id ||
      "";
    const campaignObjective = ad.campaign?.objective || "";
    const destinationType = ad.adset?.destination_type || "";
    const adsetOptimizationGoal = ad.adset?.optimization_goal || "";
    return [
      pageId,
      campaignObjective,
      destinationType,
      adsetOptimizationGoal,
    ].join("::");
  }

  async getDetailAds(
    accessToken: string,
    ids: string[],
  ): Promise<FacebookResponse<FacebookAd>> {
    if (!ids?.length) {
      throw new BadRequestException("Danh sách ads trống");
    }

    const url = `${FACEBOOK_GRAPH_API_URL}`;

    const params: Record<string, any> = {
      ids: ids.join(","),
      access_token: accessToken,
      fields: FACEBOOK_ADS_FIELDS_DETAILED,
    };

    try {
      const { data } = await this.http.axiosRef.get<Record<string, FacebookAd>>(
        url,
        {
          params,
          headers: { "Cache-Control": "no-store" },
        },
      );

      // Facebook trả về object có key = id, value = ad detail
      const result: FacebookResponse<FacebookAd> = {
        data: Object.values(data),
        paging: undefined,
      };

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  /** Xây cây kế hoạch theo pattern để log (trước khi gọi API) */
  private buildScalePlanTree(
    pattern: string,
    sampleAds: FacebookAd[],
    adAccountId: string,
    config?: FacebookAdsConfig,
  ) {
    const [campaignCount, adsetCount, adCount] = pattern.split("-").map(Number);
    const first = sampleAds[0];

    const campaigns = Array.from({ length: campaignCount }).map(() => {
      const campaignPayload = {
        name: `[Scale] ${first?.campaign?.id || "Campaign"}`,
        objective: first?.campaign?.objective,
        status: CampaignStatus.ACTIVE,
        special_ad_categories: first?.campaign?.special_ad_categories ?? [],
      };

      const adsets = Array.from({ length: adsetCount }).map(() => {
        // base adset
        const adsetPayload: FacebookAdsetDto = {
          name: `[Scale] ${first?.adset?.id || "Adset"}`,
          daily_budget:
            first?.adset?.daily_budget ??
            first?.campaign?.daily_budget ??
            undefined,
          billing_event: first?.adset?.billing_event,
          destination_type: first?.adset?.destination_type,
          optimization_goal: first?.adset?.optimization_goal,
          promoted_object: first?.adset?.promoted_object,
          targeting: { ...((first?.adset?.targeting ?? {}) as any) },
          bid_strategy:
            first?.adset?.bid_strategy ??
            first?.campaign?.bid_strategy ??
            undefined,
          bid_amount:
            first?.adset?.bid_amount ??
            first?.campaign?.bid_amount ??
            undefined,
          status: AdsetStatus.ACTIVE,
        };
        if (!adsetPayload.targeting) adsetPayload.targeting = {};
        /** =========== Apply config overrides =========== */
        if (config) {
          // random age
          if (
            config.ageMinFrom !== undefined &&
            config.ageMinTo !== undefined &&
            config.ageMaxFrom !== undefined &&
            config.ageMaxTo !== undefined
          ) {
            const minAge = randomInt(config.ageMinFrom, config.ageMinTo);
            const maxAge = randomInt(config.ageMaxFrom, config.ageMaxTo);
            adsetPayload.targeting.age_min = minAge;
            adsetPayload.targeting.age_max = maxAge;
          }

          // genders
          if (config.genders && config.genders.length > 0) {
            adsetPayload.targeting.genders = config.genders;
          }

          // selected device
          if (config.selectedDevice) {
            adsetPayload.targeting.device_platforms = [config.selectedDevice];
          }

          // budget
          if (
            config.budgetFrom !== undefined &&
            config.budgetTo !== undefined &&
            config.budgetFrom < config.budgetTo
          ) {
            adsetPayload.daily_budget = String(
              randomInt(config.budgetFrom, config.budgetTo),
            );
          }

          // time start
          if (config.timeStart !== undefined) {
            const [hourStr, minuteStr] = config.timeStart.split(":");
            const hour = parseInt(hourStr, 10);
            const minute = parseInt(minuteStr, 10);

            const now = new Date();

            // Tạo object thời gian bắt đầu dựa trên hôm nay
            const start = new Date(now);
            start.setHours(hour, minute, 0, 0);

            // Nếu đã quá giờ start_time hôm nay thì chuyển sang ngày mai
            if (start <= now) {
              start.setDate(start.getDate() + 1);
            }

            // Facebook cần dạng ISO string, thường là UTC
            adsetPayload.start_time = start.toISOString();
          }
        }

        /** =========== build ads =========== */
        const ads = Array.from({ length: adCount }).map((_a, aIdx) => {
          const src = sampleAds[aIdx % sampleAds.length];
          return {
            sourceAdId: src.id,
            payload: {
              name: `[Scale] ${src.id || "Ad"}`,
              adset_id: "{adset_id}",
              creative: { creative_id: src.creative?.id },
              status: AdStatus.ACTIVE,
            },
          };
        });

        return { payload: adsetPayload, ads };
      });

      return { payload: campaignPayload, adsets };
    });

    return {
      adAccountId,
      pattern,
      sourceAdIds: sampleAds.map((a) => a.id),
      campaigns, // cây kế hoạch
    };
  }

  async scaleAds(
    patterns: ScalePattern[],
    ads: FacebookAd[],
    adAccountId: string,
    accessToken: string,
    config?: FacebookAdsConfig,
  ) {
    for (const group of patterns) {
      const sampleAds = ads.filter((a) => group.ids.includes(a.id));
      if (!sampleAds.length) continue;

      // 1) Tạo kế hoạch (tree) & lưu 1 log batch (PENDING)
      const plan = this.buildScalePlanTree(
        group.pattern,
        sampleAds,
        adAccountId,
        config,
      );

      // Bắt đầu ghi log pending.
      const batchLog = await this.adActionLogService.createBatch({
        adAccountId,
        entityType: AdEntityType.CAMPAIGN, // root là campaign cho scale
        actionType: AdActionType.CREATE_NEW_AD,
        description: `Sao chép quảng cáo theo mẫu ${group.pattern}`,
        sourceAdIds: plan.sourceAdIds,
        payload: plan,
      });

      // 2) Thực thi và gắn kết quả vào bản sao của plan
      //    => Chỉ 1 lần update finishBatch ở cuối
      const exec = JSON.parse(JSON.stringify(plan)); // deep clone đơn giản
      const errors: any[] = [];

      try {
        // Xử lý danh sách chiến dịch
        for (const camp of exec.campaigns) {
          const { data: campRes } = await this.http.axiosRef.post(
            `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/campaigns`,
            { ...camp.payload, access_token: accessToken },
            {
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
              },
            },
          );
          camp.result = { status: "SUCCESS", id: campRes.id };

          // Xử lý danh sách Nhóm quảng cáo
          for (const adset of camp.adsets) {
            adset.payload.campaign_id = campRes.id;
            try {
              const { data: adsetRes } = await this.http.axiosRef.post(
                `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/adsets`,
                { ...adset.payload, access_token: accessToken },
                {
                  headers: {
                    "Content-Type": "application/json",
                    "Cache-Control": "no-store",
                  },
                },
              );
              adset.result = { status: "SUCCESS", id: adsetRes.id };

              // Xử lý danh sách Quảng cáo
              for (const ad of adset.ads) {
                ad.payload.adset_id = adsetRes.id;

                try {
                  const { data: adRes } = await this.http.axiosRef.post(
                    `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/ads`,
                    { ...ad.payload, access_token: accessToken },
                    {
                      headers: {
                        "Content-Type": "application/json",
                        "Cache-Control": "no-store",
                      },
                    },
                  );
                  // const adRes = { id: "{ad_id}" }; // mock
                  ad.result = { status: "SUCCESS", id: adRes.id };
                  if (adRes.id) {
                    await this.notifyAllUseCase.execute({
                      status: NotificationStatus.SUCCESS,
                      type: NotificationType.SYSTEM,
                      title: "Tạo bản sao quảng cáo thành công",
                      content: `Quảng cáo #${adRes.id} đã được hệ thống thêm mới vào tài khoản ${adAccountId}.`,
                    });
                  }
                } catch (e: any) {
                  ad.result = {
                    status: "FAILED",
                    error: e?.response?.data || String(e),
                  };
                  errors.push(ad.result.error);
                }
              }
            } catch (e: any) {
              adset.result = {
                status: "FAILED",
                error: e?.response?.data || String(e),
              };
              errors.push(adset.result.error);
            }
          }
        }

        const hasFail =
          exec.campaigns.some((c) => c.result?.status === "FAILED") ||
          exec.campaigns.some((c) =>
            c.adsets?.some(
              (s) =>
                s.result?.status === "FAILED" ||
                s.ads?.some((a) => a.result?.status === "FAILED"),
            ),
          );

        await this.adActionLogService.finishBatch(
          batchLog.id,
          hasFail ? AdActionStatus.FAILED : AdActionStatus.SUCCESS,
          exec,
          hasFail ? { errors } : undefined,
        );
      } catch (e: any) {
        // Lỗi cấp batch
        errors.push(e?.response?.data || String(e));
        await this.adActionLogService.finishBatch(
          batchLog.id,
          AdActionStatus.FAILED,
          exec, // lưu những gì đã làm được
          { errors },
        );
      }
    }
  }
}
