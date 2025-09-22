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
import { PatternConfig } from "./types/pattern-scale.type";
import { FacebookAdAccountsService } from "../facebook-ad-accounts/facebook-ad-accounts.service";
import { FacebookAdsetsService } from "../facebook-adsets/facebook-adsets.service";
import { FacebookAd, FacebookResponse } from "../facebook/types";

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
  ) {}

  private pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /**
   * Lấy 1 pattern random theo số lượng ids và gán id vào cấu trúc
   */
  assignPatterns(ids: string[]) {
    const candidates = this.patterns[ids.length];
    if (!candidates) {
      throw new Error(`Chưa có pattern cho ${ids.length} ads`);
    }

    const pattern = this.pickRandom(candidates);

    // mapping id thật vào config
    const campaigns = pattern.structure.map((campaign) => ({
      adsets: campaign.adsets.map((adset) => ({
        ads: adset.ads.map((i) => ids[i]),
      })),
    }));

    return {
      name: pattern.name,
      campaigns,
    };
  }

  buildGroupKey(ad: FacebookAd): string {
    const pageId = ad.creative?.object_story_spec?.page_id || "";
    const campaignObjective = ad.campaign?.objective || "";
    const adsetOptimizationGoal = ad.adset?.optimization_goal || "";
    return `${pageId}::${campaignObjective}::${adsetOptimizationGoal}`;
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

  async scaleAds(
    patterns: { size: number; ids: string[]; pattern: string }[],
    ads: FacebookAd[],
    adAccountId: string,
  ) {
    for (const group of patterns) {
      const [campaignCount, adsetCount, adCount] = group.pattern
        .split("-")
        .map(Number);

      const sampleAds = ads.filter((a) => group.ids.includes(a.id));
      if (!sampleAds.length) continue;

      for (let c = 0; c < campaignCount; c++) {
        // 🟢 Giả lập payload Campaign
        const campaignPayload = {
          name: `[Scale] ${sampleAds[0].campaign?.id || "Campaign"}`,
          objective: sampleAds[0].campaign?.objective,
          status: "PAUSED",
        };
        const campaignUrl = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/campaigns`;

        console.log("CREATE CAMPAIGN:", campaignUrl, campaignPayload);

        for (let s = 0; s < adsetCount; s++) {
          // 🟢 Giả lập payload Adset
          const adsetPayload = {
            name: `[Scale] ${sampleAds[0].adset?.id || "Adset"}`,
            campaign_id: "{campaign_id}", // giả sử nhận về từ campaign
            daily_budget: sampleAds[0].adset?.daily_budget,
            billing_event: sampleAds[0].adset?.billing_event,
            optimization_goal: sampleAds[0].adset?.optimization_goal,
            targeting: sampleAds[0].adset?.targeting,
            status: "PAUSED",
          };
          const adsetUrl = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/adsets`;

          console.log("  CREATE ADSET:", adsetUrl, adsetPayload);

          for (let a = 0; a < adCount; a++) {
            const sourceAd = sampleAds[a % sampleAds.length];

            // 🟢 Giả lập payload Ad
            const adPayload = {
              name: `[Scale] ${sourceAd.id || "Ad"}`,
              adset_id: "{adset_id}", // giả sử nhận về từ adset
              creative: {
                creative_id: sourceAd.creative?.id, // ✅ chỉ truyền id
              },
              status: "PAUSED",
            };
            const adUrl = `${FACEBOOK_GRAPH_API_URL}/${adAccountId}/ads`;

            console.log("    CREATE AD:", adUrl, adPayload);
          }
        }
      }
    }
  }
}
