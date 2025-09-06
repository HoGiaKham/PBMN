import { FacebookAd } from "src/domains/facebook/types";

export interface WorkflowTreeJob {
  metadata: any;
}

export interface WorkflowActionJob {
  metadata: any;
  currentNodeId: string;
  accountId: number;
  channelId: number;
  providerChannelId: string;
  accessToken: string;
}

export interface WorkflowFacebookJob {
  metadata: any;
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
