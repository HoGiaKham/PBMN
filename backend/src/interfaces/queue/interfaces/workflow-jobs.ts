import { FacebookAd } from "src/domains/facebook-domain/facebook/types";
import { FacebookAdsConfig } from "src/domains/workflow/application/dto";
import { ScheduleType } from "src/domains/workflow/types";

export interface WorkflowAutomationJob {
  trigger: "default" | "auto" | "scheduler";
  scheduleType?: ScheduleType;
  time?: string;
  workflows?: string[];
}

export interface WorkflowTreeJob {
  workflowId: string;
  metadata: any;
  _ctx: {
    batchId: string;
    workflowRunId: string;
  };
}

export interface WorkflowFacebookBase {
  currentNodeId: string;
  accountId: string;
  channelId: string;
  providerChannelId: string;
  accessToken: string;
}

export interface WorkflowFacebookExecutor extends WorkflowFacebookBase {
  config?: FacebookAdsConfig;
}

export interface WorkflowBaseJob extends WorkflowFacebookBase {
  metadata: any;
  workflowId: string;
}

// Job dành cho workflow_action
export interface WorkflowActionJob extends WorkflowBaseJob {
  _ctx: {
    batchId: string;
    workflowRunId: string;
    workflowAccountRunId: string;
  };
}

export interface WorkflowActionProcessJob extends WorkflowBaseJob {
  actionType: "create_new_ad" | "pause_ad";
  adSet: FacebookAd[];
  _ctx: {
    batchId: string;
    workflowRunId: string;
    workflowAccountRunId: string;
  };
}

// Job dành cho workflow_facebook
export interface WorkflowFacebookJob extends WorkflowBaseJob {
  _ctx: {
    batchId: string;
    workflowRunId: string;
    workflowAccountRunId: string;
  };
}

// Job dành cho workflow_validate
export interface WorkflowValidateJob extends WorkflowFacebookJob {
  ad: FacebookAd;
}
