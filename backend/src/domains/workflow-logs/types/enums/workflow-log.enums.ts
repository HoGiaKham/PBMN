// src/shared/workflow-logs/workflow-log.enums.ts

export enum WorkflowRunStatus {
  RUNNING = "RUNNING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

export enum WorkflowAccountRunStatus {
  RUNNING = "RUNNING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

export enum AdEventType {
  FETCH = "FETCH",
  VALIDATE = "VALIDATE",
}

export enum AdEventResult {
  OK = "OK",
  PASS = "PASS",
  FAIL = "FAIL",
}

export enum ActionEventResult {
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
}
