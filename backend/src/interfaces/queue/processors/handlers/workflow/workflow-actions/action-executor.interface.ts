// src/workflow/actions/interfaces/action-executor.interface.ts
import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { WorkflowFacebookBase } from "src/interfaces/queue/interfaces/workflow-jobs";

export interface IActionExecutor {
  readonly type: string; // ví dụ: "create_new_ad", "pause_ad"
  execute(
    adSet: FacebookAd[],
    metadata: WorkflowFacebookBase,
  ): Promise<{ success: number; failed: number }>;
}
