import { AdMetadata } from "./upload-file.type"

export interface BatchItem {
  url: string
  sessionId: string
  size: number
  adMetadata: AdMetadata
}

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
