import { FacebookAd } from "src/domains/facebook/types";
import { ScheduleType } from "src/domains/workflow/types";
export interface WorkflowBaseJob {
  metadata: any;
  workflowId: number;
  _ctx: any;
}

export interface WorkflowAutomationJob {
  trigger: "default" | "auto" | "scheduler";
  scheduleType?: ScheduleType;
  time?: string;
  workflows?: number[];
}

export interface WorkflowTreeJob extends WorkflowBaseJob {
  metadata: any;
  _ctx: any;
}

export interface WorkflowActionJob extends WorkflowBaseJob {
  currentNodeId: string;
  accountId: number;
  channelId: number;
  providerChannelId: string;
  accessToken: string;
}

export interface WorkflowFacebookJob extends WorkflowBaseJob {
  currentNodeId: string;
  accountId: number;
  channelId: number;
  providerChannelId: string;
  accessToken: string;
}

export interface WorkflowValidateJob extends WorkflowFacebookJob {
  ad: FacebookAd;
}

export interface WorkflowRunRecord {
  totalJobs: number;
  completedJobs: number;
  status: "RUNNING" | "COMPLETED" | "FAILED";
}
