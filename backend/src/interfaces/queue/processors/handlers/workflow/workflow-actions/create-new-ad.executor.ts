import { Injectable } from "@nestjs/common";
import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { WorkflowFacebookBase } from "src/interfaces/queue/interfaces/workflow-jobs";
import { WORKFLOW_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IActionExecutor } from "./action-executor.interface";
import { FacebookAdsScaleService } from "src/domains/facebook-domain/facebook-ad-action/facebook-ad-scale.service";

@Injectable()
export class CreateNewAdExecutor implements IActionExecutor {
  readonly type = WORKFLOW_ACTIONS.CREATE_NEW_AD;

  constructor(private readonly facebookAdsService: FacebookAdsScaleService) {}

  async execute(
    adSet: FacebookAd[],
    metadata: WorkflowFacebookBase,
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    // Lấy chi tiết ads từ Graph API
    const response = await this.facebookAdsService.getDetailAds(
      metadata.accessToken,
      adSet.map((ad) => ad.id),
    );

    const adsWin = response.data;
    if (!adsWin.length) {
      return { success, failed };
    }

    // 1. Gom nhóm ads theo page_id + campaign objective + adset optimization_goal
    const groups: Record<string, FacebookAd[]> = {};
    for (const ad of adsWin) {
      const key = this.facebookAdsService.buildGroupKey(ad);
      if (!groups[key]) groups[key] = [];
      groups[key].push(ad);
    }

    // 2. Scale theo từng nhóm
    for (const [key, ads] of Object.entries(groups)) {
      try {
        const ids = ads.map((ad) => ad.id);
        const patternResult = this.facebookAdsService.assignPatterns(ids);

        console.log(
          `🟢 Group ${key}: ${ids.length} ads → pattern ${patternResult.name}`,
        );

        await this.facebookAdsService.scaleAds(
          [
            {
              size: ids.length,
              ids,
              pattern: patternResult.name,
            },
          ],
          ads,
          metadata.providerChannelId,
        );

        success += ids.length;
      } catch (err) {
        console.error(`❌ Error scaling group ${key}`, err.message);
        failed += ads.length;
      }
    }

    return { success, failed };
  }
}
