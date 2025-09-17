import { AdJob } from "./ad-job.type"

export type AdBatchStatus = "pending" | "running" | "partial_failed" | "failed" | "succeeded"

export interface AdBatch {
  id: number
  userId: number
  status: AdBatchStatus
  total: number
  done: number
  failed: number
  jobs?: AdJob[] // optional vì khi gọi danh sách batch có thể không trả kèm jobs
  createdAt: string
  updatedAt: string
}
