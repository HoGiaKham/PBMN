"use client"

import {
  WORKFLOW_ACCOUNT_RUNS_KEY,
  WORKFLOW_ACCOUNT_SUMMARY_KEY,
  WORKFLOW_ACTION_EVENTS_KEY,
  WORKFLOW_AD_EVENTS_KEY,
  WORKFLOW_BATCH_TREE_KEY,
  WORKFLOW_BATCHES_KEY,
  WORKFLOW_RUNS_KEY,
} from "@/lib/constants"
import { useQuery, type UseQueryOptions, type UseQueryResult } from "@tanstack/react-query"
import type {
  ActionEventsFilterParams,
  AdEventsFilterParams,
  BatchFilterParams,
  PageParams,
  WorkflowAccountRun,
  WorkflowActionEvent,
  WorkflowAdEvent,
  WorkflowBatch,
  WorkflowRun,
} from "@/features/workflow-logs/types"
import {
  type AccountSummary,
  type BatchTree,
  getActionEvents,
  getAdEvents,
  getBatchTreeByKey,
  getSummaryByAccount,
  getWorkflowAccounts,
  getWorkflowBatches,
  getWorkflowRuns,
} from "@/features/workflow-logs/services/workflow-logs.service"
import { queryClientParams } from "@/lib/server"
import { type PaginatedResult } from "@/lib/shared/types"

function withDefaults<TQueryFnData, TError, TData = TQueryFnData>(
  options?: UseQueryOptions<TQueryFnData, TError, TData>,
): Omit<UseQueryOptions<TQueryFnData, TError, TData>, "queryKey" | "queryFn"> {
  return {
    ...queryClientParams,
    ...(options ?? {}),
  }
}

/** =========================
 * Batches (LIST, id optional qua params)
 * ========================= */
export function useWorkflowBatchesQuery(
  params: BatchFilterParams & PageParams = {},
  options?: UseQueryOptions<PaginatedResult<WorkflowBatch>, Error>,
): UseQueryResult<PaginatedResult<WorkflowBatch>, Error> {
  return useQuery({
    queryKey: [WORKFLOW_BATCHES_KEY, params],
    queryFn: () => getWorkflowBatches(params),
    ...withDefaults(options),
  })
}

/** =========================
 * Runs (LIST, runId/batchId optional)
 * ========================= */
export function useWorkflowRunsQuery(
  params: { runId?: string; batchId?: string } & PageParams = {},
  options?: UseQueryOptions<PaginatedResult<WorkflowRun>, Error>,
): UseQueryResult<PaginatedResult<WorkflowRun>, Error> {
  return useQuery({
    queryKey: [WORKFLOW_RUNS_KEY, params],
    queryFn: () => getWorkflowRuns(params),
    ...withDefaults(options),
  })
}

/** =========================
 * Account runs (LIST, accountRunId/runId optional)
 * ========================= */
export function useWorkflowAccountsQuery(
  params: { accountRunId?: string; runId?: string } & PageParams = {},
  options?: UseQueryOptions<PaginatedResult<WorkflowAccountRun>, Error>,
): UseQueryResult<PaginatedResult<WorkflowAccountRun>, Error> {
  return useQuery({
    queryKey: [WORKFLOW_ACCOUNT_RUNS_KEY, params],
    queryFn: () => getWorkflowAccounts(params),
    ...withDefaults(options),
  })
}

/** =========================
 * Ad events (LIST, accountRunId optional)
 * ========================= */
export function useAdEventsQuery(
  params: AdEventsFilterParams & { accountRunId?: string } & PageParams = {},
  options?: UseQueryOptions<PaginatedResult<WorkflowAdEvent>, Error>,
): UseQueryResult<PaginatedResult<WorkflowAdEvent>, Error> {
  return useQuery({
    queryKey: [WORKFLOW_AD_EVENTS_KEY, params],
    queryFn: () => getAdEvents(params),
    ...withDefaults(options),
  })
}

/** =========================
 * Action events (LIST, accountRunId optional)
 * ========================= */
export function useActionEventsQuery(
  params: ActionEventsFilterParams & { accountRunId?: string } & PageParams = {},
  options?: UseQueryOptions<PaginatedResult<WorkflowActionEvent>, Error>,
): UseQueryResult<PaginatedResult<WorkflowActionEvent>, Error> {
  return useQuery({
    queryKey: [WORKFLOW_ACTION_EVENTS_KEY, params],
    queryFn: () => getActionEvents(params),
    ...withDefaults(options),
  })
}

/** =========================
 * Summary (vẫn cần đủ input)
 * ========================= */
export function useAccountSummaryQuery(
  batchId: string | undefined,
  provider: string | undefined,
  accountId: string | undefined,
  options?: UseQueryOptions<AccountSummary, Error>,
): UseQueryResult<AccountSummary, Error> {
  const enabled = !!batchId && !!provider && !!accountId
  return useQuery({
    queryKey: enabled
      ? [WORKFLOW_ACCOUNT_SUMMARY_KEY, { batchId, provider, accountId }]
      : [WORKFLOW_ACCOUNT_SUMMARY_KEY, "disabled"],
    queryFn: () => getSummaryByAccount(batchId as string, provider as string, accountId as string),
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
