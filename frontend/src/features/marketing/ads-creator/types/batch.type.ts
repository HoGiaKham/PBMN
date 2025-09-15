export interface BatchJob {
  id: number
  uploadFileId: number
}

export interface BatchResponse {
  batchId: number
  totalRequested: number
  totalAccepted: number
  totalRejected: number
  jobs: BatchJob[]
  errors: { index: number; error: string }[]
}
