import { AdJobLog } from "./ad-job-log.type"

export type JobStatus = "pending" | "running" | "failed" | "succeeded"

/**
 * Job quảng cáo
 */
export interface AdJob {
  id: number
  batchId: number
  payload: Record<string, any>
  result?: Record<string, any> | null
  status: JobStatus
  attempts: number
  maxAttempts: number
  errorMessage?: string | null
  logs?: AdJobLog[]
  createdAt: Date
  updatedAt: Date
}
