import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { FacebookAdsConfig } from "src/domains/workflow/dto";
import { ScheduleType } from "src/domains/workflow/types";

export interface WorkflowAutomationJob {
  trigger: "default" | "auto" | "scheduler";
  scheduleType?: ScheduleType;
  time?: string;
  workflows?: number[];
}

export interface WorkflowTreeJob {
  workflowId: number;
  metadata: any;
  _ctx: {
    batchId: number;
    workflowRunId: number;
  };
}

export interface WorkflowFacebookBase {
  currentNodeId: string;
  accountId: number;
  channelId: number;
  providerChannelId: string;
  accessToken: string;
}

export interface WorkflowFacebookExecutor extends WorkflowFacebookBase {
  config?: FacebookAdsConfig;
}

export interface WorkflowBaseJob extends WorkflowFacebookBase {
  metadata: any;
  workflowId: number;
}

// Job dành cho workflow_action
export interface WorkflowActionJob extends WorkflowBaseJob {
  _ctx: {
    batchId: number;
    workflowRunId: number;
    workflowAccountRunId: number;
  };
}

export interface WorkflowActionProcessJob extends WorkflowBaseJob {
  actionType: "create_new_ad" | "pause_ad";
  adSet: FacebookAd[];
  _ctx: {
    batchId: number;
    workflowRunId: number;
    workflowAccountRunId: number;
  };
}

// Job dành cho workflow_facebook
export interface WorkflowFacebookJob extends WorkflowBaseJob {
  _ctx: {
    batchId: number;
    workflowRunId: number;
    workflowAccountRunId: number;
  };
}

// Job dành cho workflow_validate
export interface WorkflowValidateJob extends WorkflowFacebookJob {
  ad: FacebookAd;
  _ctx: {
    batchId: number;
    workflowRunId: number;
    workflowAccountRunId: number;
  };
}
