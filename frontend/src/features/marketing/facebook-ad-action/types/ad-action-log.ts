// src/types/ad-action-log.ts
import { AdActionType, AdEntityType, AdActionStatus } from "./enums/ad-action-log.enum"

export interface AdActionLog {
  id: string
  adAccountId: string
  sourceAdId?: string
  sourceAdIds?: string[]
  entityType: AdEntityType
  actionType: AdActionType
  description?: string 
  payload: any
  response?: any
  error?: any
  status: AdActionStatus
  createdAt: string
  updatedAt: string
}
