import { HttpService } from "@nestjs/axios";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import {
  FACEBOOK_ADS_FIELDS_DETAILED,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { FacebookCampaignsService } from "../facebook-campaigns/facebook-campaigns.service";
import { PatternConfig, ScalePattern } from "./types/pattern-scale.type";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookAdsetsService } from "../facebook-adsets/facebook-adsets.service";
import { FacebookAd, FacebookResponse } from "../facebook/types";
import { AdActionLogService } from "./ad-action-log.service";
import {
  AdActionStatus,
  AdActionType,
  AdEntityType,
} from "./types/enums/ad-action-log.enum";

@Injectable()
export class FacebookAdsScaleService {
  private readonly logger = new Logger(FacebookAdsScaleService.name);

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
    private readonly notificationService: NotificationService,
    private readonly notificationGateway: NotificationGateway,
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    private readonly fbAdAccountsService: FacebookAdAccountsService,
    private readonly fbCampaignsService: FacebookCampaignsService,
    private readonly fbAdsetsService: FacebookAdsetsService,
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
    const pageId = ad.creative?.object_story_spec?.page_id || "";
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
  ) {
    const [campaignCount, adsetCount, adCount] = pattern.split("-").map(Number);
    const first = sampleAds[0];

    const campaigns = Array.from({ length: campaignCount }).map(() => {
      const campaignPayload = {
        name: `[Scale] ${first?.campaign?.id || "Campaign"}`,
        objective: first?.campaign?.objective,
        status: "PAUSED",
        // có thể bổ sung buying_type, special_ad_categories... nếu cần
      };

      const adsets = Array.from({ length: adsetCount }).map(() => {
        const adsetPayload = {
          name: `[Scale] ${first?.adset?.id || "Adset"}`,
          // campaign_id sẽ cập nhật khi đã tạo campaign
          campaign_id: "{campaign_id}",
          daily_budget: first?.adset?.daily_budget,
          billing_event: first?.adset?.billing_event,
          optimization_goal: first?.adset?.optimization_goal,
          targeting: first?.adset?.targeting,
          status: "PAUSED",
        };

        const ads = Array.from({ length: adCount }).map((_a, aIdx) => {
          const src = sampleAds[aIdx % sampleAds.length];
          return {
            sourceAdId: src.id,
            payload: {
              name: `[Scale] ${src.id || "Ad"}`,
              adset_id: "{adset_id}",
              creative: { creative_id: src.creative?.id },
              status: "PAUSED",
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
  ) {
    for (const group of patterns) {
      const sampleAds = ads.filter((a) => group.ids.includes(a.id));
      if (!sampleAds.length) continue;

      // 1) Tạo kế hoạch (tree) & lưu 1 log batch (PENDING)
      const plan = this.buildScalePlanTree(
        group.pattern,
        sampleAds,
        adAccountId,
      );

      const batchLog = await this.adActionLogService.createBatch({
        adAccountId,
        entityType: AdEntityType.CAMPAIGN, // root là campaign cho scale
        actionType: AdActionType.CREATE,
        description: `Sao chép quảng cáo theo mẫu ${group.pattern}`,
        sourceAdIds: plan.sourceAdIds,
        payload: plan,
      });

      // 2) Thực thi (demo: mock API) và gắn kết quả vào bản sao của plan
      //    => Chỉ 1 lần update finishBatch ở cuối
      const exec = JSON.parse(JSON.stringify(plan)); // deep clone đơn giản
      const errors: any[] = [];

      try {
        // Loop campaigns
        for (const camp of exec.campaigns) {
          // const { data: campRes } = await this.http.axiosRef.post(`${FACEBOOK_GRAPH_API_URL}/${adAccountId}/campaigns`, camp.payload);
          const campRes = { id: "{campaign_id}" }; // mock
          camp.result = { status: "SUCCESS", id: campRes.id };
          // update campaign_id vào adset payloads
          for (const aset of camp.adsets) {
            aset.payload.campaign_id = campRes.id;

            // const { data: asetRes } = await this.http.axiosRef.post(`${FACEBOOK_GRAPH_API_URL}/${adAccountId}/adsets`, aset.payload);
            const asetRes = { id: "{adset_id}" }; // mock
            aset.result = { status: "SUCCESS", id: asetRes.id };

            // Loop ads
            for (const ad of aset.ads) {
              ad.payload.adset_id = asetRes.id;
              try {
                // const { data: adRes } = await this.http.axiosRef.post(`${FACEBOOK_GRAPH_API_URL}/${adAccountId}/ads`, ad.payload);
                const adRes = { id: "{ad_id}" }; // mock
                ad.result = { status: "SUCCESS", id: adRes.id };
              } catch (e: any) {
                ad.result = {
                  status: "FAILED",
                  error: e?.response?.data || String(e),
                };
                errors.push(ad.result.error);
              }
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
