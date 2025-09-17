export interface BatchJobResponse {
  id: number
  uploadFileId: number
}

export interface BatchResponse {
  batchId: number
  totalRequested: number
  totalAccepted: number
  totalRejected: number
  jobs: BatchJobResponse[]
  errors: { index: number; error: string }[]
}
