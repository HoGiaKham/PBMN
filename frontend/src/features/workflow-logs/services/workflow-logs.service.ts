// src/services/workflow-logs.ts
import { buildQueryParams, httpRequest } from "@/lib/server"
import { PaginatedResult } from "@/lib/types"
import {
  ActionEventsFilterParams,
  AdEventsFilterParams,
  BatchFilterParams,
  PageParams,
  WorkflowAccountRun,
  WorkflowActionEvent,
  WorkflowAdEvent,
  WorkflowBatch,
  WorkflowRun,
} from "../types"

/** ===== API calls ===== */

/** Batches */
export async function getWorkflowBatches(
  params: BatchFilterParams = {},
): Promise<PaginatedResult<WorkflowBatch>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/batches`, { method: "GET", query })
}

export async function getWorkflowBatch(batchId: number): Promise<WorkflowBatch> {
  return httpRequest(`/workflow-logs/batches/${batchId}`, { method: "GET" })
}

/** Runs */
export async function getWorkflowRunsInBatch(
  batchId: number,
  params: PageParams = {},
): Promise<PaginatedResult<WorkflowRun>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/batches/${batchId}/runs`, { method: "GET", query })
}

export async function getWorkflowRun(runId: number): Promise<WorkflowRun> {
  return httpRequest(`/workflow-logs/runs/${runId}`, { method: "GET" })
}

/** Account runs */
export async function getAccountsInRun(
  runId: number,
  params: PageParams = {},
): Promise<PaginatedResult<WorkflowAccountRun>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/runs/${runId}/accounts`, { method: "GET", query })
}

export async function getAccountRun(accountRunId: number): Promise<WorkflowAccountRun> {
  return httpRequest(`/workflow-logs/accounts/${accountRunId}`, { method: "GET" })
}

/** Ad events */
export async function getAdEventsByAccountRun(
  accountRunId: number,
  params: AdEventsFilterParams = {},
): Promise<PaginatedResult<WorkflowAdEvent>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/accounts/${accountRunId}/ad-events`, { method: "GET", query })
}

/** Action events */
export async function getActionEventsByAccountRun(
  accountRunId: number,
  params: ActionEventsFilterParams = {},
): Promise<PaginatedResult<WorkflowActionEvent>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/accounts/${accountRunId}/action-events`, {
    method: "GET",
    query,
  })
}

/** Summary nhanh theo account trong 1 batch */
export type AccountSummary = {
  fetched: number
  pass: number
  fail: number
  acted: number
  workflowAccountRunId?: number
}

export async function getSummaryByAccount(
  batchId: number,
  provider: string,
  accountId: string,
): Promise<AccountSummary> {
  const query = buildQueryParams({ batchId, provider, accountId })
  return httpRequest(`/workflow-logs/summary/account`, { method: "GET", query })
}

/** (Tuỳ chọn) Lấy nhanh “tree” theo batchKey */
export type BatchTree = {
  ok: boolean
  batch: WorkflowBatch
  runs: WorkflowRun[]
  accounts: WorkflowAccountRun[]
}
export async function getBatchTreeByKey(batchKey: string): Promise<BatchTree> {
  return httpRequest(`/workflow-logs/batches/by-key/${encodeURIComponent(batchKey)}/tree`, {
    method: "GET",
  })
}
