import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { AdJob } from "./ad-job.type"

export type AdBatchStatus = "pending" | "running" | "partial_failed" | "failed" | "succeeded"

export interface AdBatch extends IdentifiableEntity, TimestampedEntity {
  userId: string
  status: AdBatchStatus
  total: number
  done: number
  failed: number
  jobs?: AdJob[]
}
