import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export type LogStatus = "info" | "success" | "error"

/**
 * Log của một job quảng cáo
 */
export interface AdJobLog extends IdentifiableEntity, TimestampedEntity {
  jobId: string
  step: string
  status: LogStatus
  message: string
  meta?: Record<string, any> | null
}
