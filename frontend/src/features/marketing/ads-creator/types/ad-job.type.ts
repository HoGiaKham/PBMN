import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { AdJobLog } from "./ad-job-log.type"

export type JobStatus = "pending" | "running" | "failed" | "succeeded"

/**
 * Job quảng cáo
 */
export interface AdJob extends IdentifiableEntity, TimestampedEntity {
  batchId: string
  payload: Record<string, any>
  result?: Record<string, any> | null
  status: JobStatus
  attempts: number
  maxAttempts: number
  errorMessage?: string | null
  logs?: AdJobLog[]
}
