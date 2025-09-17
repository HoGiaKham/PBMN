export type LogStatus = "info" | "success" | "error"

/**
 * Log của một job quảng cáo
 */
export interface AdJobLog {
  id: number
  jobId: number
  step: string
  status: LogStatus
  message: string
  meta?: Record<string, any> | null
  createdAt: Date
}
