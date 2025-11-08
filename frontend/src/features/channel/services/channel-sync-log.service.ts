import { buildQueryParams, httpRequest } from "@/lib/server"

export type ChannelSyncLogStatus =
  | "QUEUED"
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "PARTIAL"

export interface ChannelSyncLog {
  id: number
  channelId: number
  accountId: number
  status: ChannelSyncLogStatus
  message?: string
  messages?: string[]
  errorMessage?: string
  errorStack?: string
  httpStatusCode?: number
  failedUrl?: string
  requestPayload?: Record<string, any>
  responseData?: Record<string, any>
  successCount: number
  failedCount: number
  startedAt?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
  channel?: {
    id: number
    providerId: string
    providerName: string
  }
}

export interface SyncStatistics {
  totalSyncs: number
  successfulSyncs: number
  failedSyncs: number
  partialSyncs: number
  queuedSyncs: number
  processingSyncs: number
  totalConversationsSynced: number
  totalConversationsFailed: number
  lastSyncAt?: string
  lastSuccessAt?: string
  recentErrors: Array<{
    channelId: number
    channelName?: string
    errorMessage?: string
    httpStatusCode?: number
    createdAt: string
  }>
}

export interface RetryableUrl {
  logId: number
  channelId: number
  channelName?: string
  failedUrl: string
  errorMessage?: string
  httpStatusCode?: number
  createdAt: string
}

/**
 * Get sync logs by account ID
 */
export async function getSyncLogsByAccountId(
  accountId: number,
  limit = 50,
): Promise<ChannelSyncLog[]> {
  const query = buildQueryParams({ accountId, limit })
  const response = await httpRequest<{ success: boolean; data: ChannelSyncLog[] }>(
    "/channel-sync-logs",
    { method: "GET", query },
  )
  return response.data || []
}

/**
 * Get sync statistics for an account
 */
export async function getSyncStatistics(accountId: number): Promise<SyncStatistics> {
  const query = buildQueryParams({ accountId })
  const response = await httpRequest<{ success: boolean; data: SyncStatistics }>(
    "/channel-sync-logs/statistics",
    { method: "GET", query },
  )
  return response.data || ({} as SyncStatistics)
}

/**
 * Get retryable URLs from failed logs
 */
export async function getRetryableUrls(accountId: number): Promise<RetryableUrl[]> {
  const query = buildQueryParams({ accountId })
  const response = await httpRequest<{ success: boolean; data: RetryableUrl[] }>(
    "/channel-sync-logs/retryable",
    { method: "GET", query },
  )
  return response.data || []
}
