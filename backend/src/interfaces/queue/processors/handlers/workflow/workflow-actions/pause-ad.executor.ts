import { Injectable } from "@nestjs/common";
import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { IActionExecutor } from "./action-executor.interface";
import { WorkflowFacebookBase } from "src/interfaces/queue/interfaces/workflow-jobs";
import { WORKFLOW_ACTIONS } from "src/shared/value-objects/queue.constants";
import { FacebookAdPauseService } from "src/domains/facebook-domain/facebook-ad-action/facebook-ad-pause.service";

@Injectable()
export class PauseAdExecutor implements IActionExecutor {
  readonly type = WORKFLOW_ACTIONS.PAUSE_AD;

  constructor(
    private readonly facebookAdPauseService: FacebookAdPauseService,
  ) {}

  async execute(
    adSet: FacebookAd[],
    metadata: WorkflowFacebookBase,
  ): Promise<{ success: number; failed: number }> {
    if (!metadata.accessToken || !metadata.providerChannelId) {
      throw new Error(
        "Missing accessToken or providerChannelId in workflow metadata",
      );
    }

    const result = await this.facebookAdPauseService.pauseAds(
      adSet,
      metadata.providerChannelId,
      metadata.accessToken,
    );

    return { success: result?.success ?? 0, failed: result?.failed ?? 0 };
  }
}
