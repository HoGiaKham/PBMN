import { Injectable } from "@nestjs/common";
import { FacebookAdsScaleService } from "src/domains/facebook-domain/facebook-ad-action/facebook-ad-scale.service";
import { ScalePattern } from "src/domains/facebook-domain/facebook-ad-action/types/pattern-scale.type";
import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { WorkflowFacebookBase } from "src/interfaces/queue/interfaces/workflow-jobs";
import { WORKFLOW_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IActionExecutor } from "./action-executor.interface";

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
      // if (!ad.creative?.object_story_spec) continue;
      const key = this.facebookAdsService.buildGroupKey(ad);
      if (!groups[key]) groups[key] = [];
      groups[key].push(ad);
    }
    const allPatterns: ScalePattern[] = [];
    // 2. Scale theo từng nhóm
    for (const [, ads] of Object.entries(groups)) {
      try {
        const ids = ads.map((ad) => ad.id);
        const patternResults = this.facebookAdsService.assignPatterns(ids);
        allPatterns.push(...patternResults);
        success += ids.length;
      } catch {
        failed += ads.length;
      }
    }

    await this.facebookAdsService.scaleAds(
      allPatterns,
      adsWin,
      metadata.providerChannelId,
    );

    return { success, failed };
  }
}
