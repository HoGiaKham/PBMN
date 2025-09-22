import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { IActionExecutor } from "./action-executor.interface";
import { WorkflowFacebookBase } from "src/interfaces/queue/interfaces/workflow-jobs";
import { WORKFLOW_ACTIONS } from "src/shared/value-objects/queue.constants";
import { Injectable } from "@nestjs/common";

@Injectable()
export class PauseAdExecutor implements IActionExecutor {
  readonly type = WORKFLOW_ACTIONS.PAUSE_AD;

  async execute(
    adSet: FacebookAd[],
    metadata: WorkflowFacebookBase,
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    // console.log(metadata);

    for (const ad of adSet) {
      try {
        // 🔧 TODO: Gọi API để pause ad
        // console.log(`[PauseAdExecutor] Pausing ad ${ad.id}`);
        success++;
      } catch {
        failed++;
      }
    }

    return { success, failed };
  }
}
