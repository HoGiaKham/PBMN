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

/** ===== Helpers ===== */
function isFiniteNum(n: any): n is number {
  return typeof n === "number" && Number.isFinite(n)
}
function firstOrThrow<T>(arr: T[] | undefined, errMsg: string): T {
  if (arr && arr.length > 0) return arr[0]
  throw new Error(errMsg)
}

/** ===== API calls (query-based) ===== */

/** Batches - query-only */
export async function getWorkflowBatches(
  params: BatchFilterParams & PageParams = {},
): Promise<PaginatedResult<WorkflowBatch>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/batches`, { method: "GET", query })
}

/** (Compat) Get single batch by id -> dùng query ?batchId= */
export async function getWorkflowBatch(batchId: number): Promise<WorkflowBatch> {
  const query = buildQueryParams({ batchId, page: 1, limit: 1 })
  const res = await httpRequest<PaginatedResult<WorkflowBatch>>(`/workflow-logs/batches`, {
    method: "GET",
    query,
  })
  return firstOrThrow(res.data, "Batch not found")
}

/** Runs - query-only */
export async function getWorkflowRuns(
  params: { runId?: number; batchId?: number } & PageParams = {},
): Promise<PaginatedResult<WorkflowRun>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/runs`, { method: "GET", query })
}

/** (Compat) Runs in batch -> chuyển sang query ?batchId= */
export async function getWorkflowRunsInBatch(
  batchId: number,
  params: PageParams = {},
): Promise<PaginatedResult<WorkflowRun>> {
  const query = buildQueryParams({ ...params, batchId })
  return httpRequest(`/workflow-logs/runs`, { method: "GET", query })
}

/** (Compat) Get single run by id -> dùng query ?runId= */
export async function getWorkflowRun(runId: number): Promise<WorkflowRun> {
  const query = buildQueryParams({ runId, page: 1, limit: 1 })
  const res = await httpRequest<PaginatedResult<WorkflowRun>>(`/workflow-logs/runs`, {
    method: "GET",
    query,
  })
  return firstOrThrow(res.data, "Run not found")
}

/** Account runs - query-only */
export async function getWorkflowAccounts(
  params: { accountRunId?: number; runId?: number } & PageParams = {},
): Promise<PaginatedResult<WorkflowAccountRun>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/accounts`, { method: "GET", query })
}

/** (Compat) Accounts in run -> chuyển sang query ?runId= */
export async function getAccountsInRun(
  runId: number,
  params: PageParams = {},
): Promise<PaginatedResult<WorkflowAccountRun>> {
  const query = buildQueryParams({ ...params, runId })
  return httpRequest(`/workflow-logs/accounts`, { method: "GET", query })
}

/** (Compat) Get single account run by id -> dùng query ?accountRunId= */
export async function getAccountRun(accountRunId: number): Promise<WorkflowAccountRun> {
  const query = buildQueryParams({ accountRunId, page: 1, limit: 1 })
  const res = await httpRequest<PaginatedResult<WorkflowAccountRun>>(`/workflow-logs/accounts`, {
    method: "GET",
    query,
  })
  return firstOrThrow(res.data, "Account run not found")
}

/** Ad events - query-only (accountRunId có thể undefined -> lấy tất cả) */
export async function getAdEvents(
  params: AdEventsFilterParams & { accountRunId?: number } & PageParams = {},
): Promise<PaginatedResult<WorkflowAdEvent>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/ad-events`, { method: "GET", query })
}

/** (Compat) Ad events by accountRun -> wrapper qua query */
export async function getAdEventsByAccountRun(
  accountRunId: number,
  params: AdEventsFilterParams = {},
): Promise<PaginatedResult<WorkflowAdEvent>> {
  const query = buildQueryParams({ ...params, accountRunId })
  return httpRequest(`/workflow-logs/ad-events`, { method: "GET", query })
}

/** Action events - query-only (accountRunId optional) */
export async function getActionEvents(
  params: ActionEventsFilterParams & { accountRunId?: number } & PageParams = {},
): Promise<PaginatedResult<WorkflowActionEvent>> {
  const query = buildQueryParams(params)
  return httpRequest(`/workflow-logs/action-events`, { method: "GET", query })
}

/** (Compat) Action events by accountRun -> wrapper qua query */
export async function getActionEventsByAccountRun(
  accountRunId: number,
  params: ActionEventsFilterParams = {},
): Promise<PaginatedResult<WorkflowActionEvent>> {
  const query = buildQueryParams({ ...params, accountRunId })
  return httpRequest(`/workflow-logs/action-events`, { method: "GET", query })
}

/** Summary nhanh theo account trong 1 batch (giữ nguyên endpoint hiện tại) */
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

/** (Tuỳ chọn) Lấy nhanh “tree” theo batchKey (giữ nguyên endpoint hiện tại) */
export type BatchTree = {
  ok: boolean
  batch: WorkflowBatch
  runs: WorkflowRun[]
  accounts: WorkflowAccountRun[]
}

export async function getBatchTreeByKey(batchKey: string): Promise<BatchTree> {
  // vẫn sử dụng route hiện có
  return httpRequest(`/workflow-logs/batches/by-key/${encodeURIComponent(batchKey)}/tree`, {
    method: "GET",
  })
}
