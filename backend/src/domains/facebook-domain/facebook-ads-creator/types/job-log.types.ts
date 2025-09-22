// src/domains/facebook-domain/facebook-ads-creator/types/job-log.types.ts

export type JobLogStatus = "info" | "success" | "error";

export interface JobLogInput {
  step: string;
  status: JobLogStatus;
  message: string;
  meta?: any;
}

export type JobStatus =
  | "pending"
  | "running"
  | "retrying"
  | "failed"
  | "succeeded";
