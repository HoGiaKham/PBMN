"use client"

import { useQuery, UseQueryOptions, UseQueryResult } from "@tanstack/react-query"
import {
  WORKFLOW_BATCHES_KEY,
  WORKFLOW_BATCH_KEY,
  WORKFLOW_RUNS_KEY,
  WORKFLOW_RUN_KEY,
  WORKFLOW_ACCOUNT_RUNS_KEY,
  WORKFLOW_ACCOUNT_RUN_KEY,
  WORKFLOW_AD_EVENTS_KEY,
  WORKFLOW_ACTION_EVENTS_KEY,
  WORKFLOW_ACCOUNT_SUMMARY_KEY,
  WORKFLOW_BATCH_TREE_KEY,
} from "@/lib/constants"

import type {
  WorkflowBatch,
  WorkflowRun,
  WorkflowAccountRun,
  WorkflowAdEvent,
  WorkflowActionEvent,
  BatchFilterParams,
  PageParams,
  AdEventsFilterParams,
  ActionEventsFilterParams,
} from "@/features/workflow-logs/types"

import {
  getWorkflowBatches,
  getWorkflowBatch,
  getWorkflowRunsInBatch,
  getWorkflowRun,
  getAccountsInRun,
  getAccountRun,
  getAdEventsByAccountRun,
  getActionEventsByAccountRun,
  getSummaryByAccount,
  getBatchTreeByKey,
  AccountSummary,
  BatchTree,
} from "@/features/workflow-logs/services/workflow-logs.service"
import { PaginatedResult } from "@/lib/types"

/** =========================
 * Helpers (defaults)
 * ========================= */
const DEFAULT_STALE = 1000 * 60 * 5 // 5 phút

function withDefaults<TQueryFnData, TError, TData = TQueryFnData>(
  options?: UseQueryOptions<TQueryFnData, TError, TData>,
): Omit<UseQueryOptions<TQueryFnData, TError, TData>, "queryKey" | "queryFn"> {
  return {
    staleTime: DEFAULT_STALE,
    retry: 1,
    refetchOnWindowFocus: false,
    ...(options ?? {}),
  }
}

/** =========================
 * Batches
 * ========================= */
export function useWorkflowBatchesQuery(
  params: BatchFilterParams,
  options?: UseQueryOptions<PaginatedResult<WorkflowBatch>, Error>,
): UseQueryResult<PaginatedResult<WorkflowBatch>, Error> {
  return useQuery({
    queryKey: [WORKFLOW_BATCHES_KEY, params],
    queryFn: () => getWorkflowBatches(params),
    ...withDefaults(options),
  })
}

export function useWorkflowBatchQuery(
  batchId: number | undefined,
  options?: UseQueryOptions<WorkflowBatch, Error>,
): UseQueryResult<WorkflowBatch, Error> {
  return useQuery({
    queryKey: batchId ? [WORKFLOW_BATCH_KEY, batchId] : [WORKFLOW_BATCH_KEY, "disabled"],
    queryFn: () => getWorkflowBatch(batchId as number),
    enabled: !!batchId,
    ...withDefaults(options),
  })
}

/** =========================
 * Runs
 * ========================= */
export function useWorkflowRunsInBatchQuery(
  batchId: number | undefined,
  params: PageParams,
  options?: UseQueryOptions<PaginatedResult<WorkflowRun>, Error>,
): UseQueryResult<PaginatedResult<WorkflowRun>, Error> {
  return useQuery({
    queryKey: batchId ? [WORKFLOW_RUNS_KEY, batchId, params] : [WORKFLOW_RUNS_KEY, "disabled"],
    queryFn: () => getWorkflowRunsInBatch(batchId as number, params),
    enabled: !!batchId,
    ...withDefaults(options),
  })
}

export function useWorkflowRunQuery(
  runId: number | undefined,
  options?: UseQueryOptions<WorkflowRun, Error>,
): UseQueryResult<WorkflowRun, Error> {
  return useQuery({
    queryKey: runId ? [WORKFLOW_RUN_KEY, runId] : [WORKFLOW_RUN_KEY, "disabled"],
    queryFn: () => getWorkflowRun(runId as number),
    enabled: !!runId,
    ...withDefaults(options),
  })
}

/** =========================
 * Account runs
 * ========================= */
export function useAccountsInRunQuery(
  runId: number | undefined,
  params: PageParams,
  options?: UseQueryOptions<PaginatedResult<WorkflowAccountRun>, Error>,
): UseQueryResult<PaginatedResult<WorkflowAccountRun>, Error> {
  return useQuery({
    queryKey: runId
      ? [WORKFLOW_ACCOUNT_RUNS_KEY, runId, params]
      : [WORKFLOW_ACCOUNT_RUNS_KEY, "disabled"],
    queryFn: () => getAccountsInRun(runId as number, params),
    enabled: !!runId,
    ...withDefaults(options),
  })
}

export function useAccountRunQuery(
  accountRunId: number | undefined,
  options?: UseQueryOptions<WorkflowAccountRun, Error>,
): UseQueryResult<WorkflowAccountRun, Error> {
  return useQuery({
    queryKey: accountRunId
      ? [WORKFLOW_ACCOUNT_RUN_KEY, accountRunId]
      : [WORKFLOW_ACCOUNT_RUN_KEY, "disabled"],
    queryFn: () => getAccountRun(accountRunId as number),
    enabled: !!accountRunId,
    ...withDefaults(options),
  })
}

/** =========================
 * Ad events
 * ========================= */
export function useAdEventsByAccountRunQuery(
  accountRunId: number | undefined,
  params: AdEventsFilterParams,
  options?: UseQueryOptions<PaginatedResult<WorkflowAdEvent>, Error>,
): UseQueryResult<PaginatedResult<WorkflowAdEvent>, Error> {
  return useQuery({
    queryKey: accountRunId
      ? [WORKFLOW_AD_EVENTS_KEY, accountRunId, params]
      : [WORKFLOW_AD_EVENTS_KEY, "disabled"],
    queryFn: () => getAdEventsByAccountRun(accountRunId as number, params),
    enabled: !!accountRunId,
    ...withDefaults(options),
  })
}

/** =========================
 * Action events
 * ========================= */
export function useActionEventsByAccountRunQuery(
  accountRunId: number | undefined,
  params: ActionEventsFilterParams,
  options?: UseQueryOptions<PaginatedResult<WorkflowActionEvent>, Error>,
): UseQueryResult<PaginatedResult<WorkflowActionEvent>, Error> {
  return useQuery({
    queryKey: accountRunId
      ? [WORKFLOW_ACTION_EVENTS_KEY, accountRunId, params]
      : [WORKFLOW_ACTION_EVENTS_KEY, "disabled"],
    queryFn: () => getActionEventsByAccountRun(accountRunId as number, params),
    enabled: !!accountRunId,
    ...withDefaults(options),
  })
}

/** =========================
 * Summary
 * ========================= */
export function useAccountSummaryQuery(
  batchId: number | undefined,
  provider: string | undefined,
  accountId: string | undefined,
  options?: UseQueryOptions<AccountSummary, Error>,
): UseQueryResult<AccountSummary, Error> {
  const enabled = !!batchId && !!provider && !!accountId
  return useQuery({
    queryKey: enabled
      ? [WORKFLOW_ACCOUNT_SUMMARY_KEY, { batchId, provider, accountId }]
      : [WORKFLOW_ACCOUNT_SUMMARY_KEY, "disabled"],
    queryFn: () => getSummaryByAccount(batchId as number, provider as string, accountId as string),
    enabled,
    ...withDefaults(options),
  })
}

/** =========================
 * Batch tree (by batchKey)
 * ========================= */
export function useBatchTreeByKeyQuery(
  batchKey: string | undefined,
  options?: UseQueryOptions<BatchTree, Error>,
): UseQueryResult<BatchTree, Error> {
  return useQuery({
    queryKey: batchKey
      ? [WORKFLOW_BATCH_TREE_KEY, batchKey]
      : [WORKFLOW_BATCH_TREE_KEY, "disabled"],
    queryFn: () => getBatchTreeByKey(batchKey as string),
    enabled: !!batchKey,
    ...withDefaults(options),
  })
}
