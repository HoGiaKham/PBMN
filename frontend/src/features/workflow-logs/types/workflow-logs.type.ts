export type ISODate = string // "2025-09-08T02:40:00.000Z"

/** ===== Entities (khớp backend) ===== */
export type WorkflowBatch = {
  id: string
  businessDate: string // "yyyy-mm-dd" (UTC)
  windowStart: ISODate
  windowEnd: ISODate
  batchKey: string // "yyyy-mm-dd_HH:MM"
  createdAt: ISODate
}

export type WorkflowRunStatus = "RUNNING" | "COMPLETED" | "FAILED"

export type WorkflowRun = {
  id: string
  batchId: string
  workflowName: string
  status: WorkflowRunStatus
  startedAt: ISODate
  finishedAt?: ISODate | null
  meta?: any
}

export type WorkflowAccountRunStatus = "RUNNING" | "COMPLETED" | "FAILED"

export type WorkflowAccountRun = {
  id: string
  batchId: string
  workflowRunId: string
  provider: string // 'facebook' ...
  accountId: string // ví dụ 'act_123'
  status: WorkflowAccountRunStatus
  startedAt: ISODate
  finishedAt?: ISODate | null
  meta?: any
}

export type AdEventType = "FETCH" | "VALIDATE"
export type AdEventResult = "OK" | "PASS" | "FAIL"

export type WorkflowAdEvent = {
  id: string
  batchId: string
  workflowRunId: string
  workflowAccountRunId: string
  adId: string
  eventType: AdEventType
  result: AdEventResult
  reason?: string | null
  ruleId?: string | null
  data?: any
  eventAt: ISODate
}

export type ActionEventResult = "SUCCESS" | "FAILED"

export type WorkflowActionEvent = {
  id: string
  batchId: string
  workflowRunId: string
  workflowAccountRunId: string
  adId: string
  action: string
  result: ActionEventResult
  reason?: string | null
  data?: any
  actionAt: ISODate
}

/** ===== Query params ===== */
export type PageParams = {
  page?: number
  limit?: number
}

export type BatchFilterParams = PageParams & {
  businessDate?: string // "yyyy-mm-dd"
  batchKey?: string // "yyyy-mm-dd_HH:MM"
}

export type AdEventsFilterParams = PageParams & {
  eventType?: AdEventType
  result?: AdEventResult
  adId?: string
}

export type ActionEventsFilterParams = PageParams & {
  action?: string
  result?: ActionEventResult
  adId?: string
}
