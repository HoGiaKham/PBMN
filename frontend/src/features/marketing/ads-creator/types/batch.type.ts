export interface BatchJobResponse {
  id: string
  uploadFileId: string
}

export interface BatchResponse {
  batchId: string
  totalRequested: number
  totalAccepted: number
  totalRejected: number
  jobs: BatchJobResponse[]
  errors: { index: number; error: string }[]
}
