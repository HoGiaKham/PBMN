import { DevicePlatform, FacebookGeoLocation } from "@/features/facebook/types"
import { ScheduleType } from "./enums/schedule.type"
import { WorkflowTypeEnum } from "./enums"

export interface Workflow {
  id: number
  name: string
  isRunning: boolean
  scheduleType: ScheduleType
  time?: string
  repeatJobKey?: string
  nodes: any[]
  edges: any[]
  metadata?: {
    nodes: any
    edges: any
    keys: any
    fields: any
    workflowType?: WorkflowTypeEnum
    facebookAdsConfig?: FacebookAdsConfig
  }
  createdBy?: number
  updatedBy?: number
  createdAt?: string
  updatedAt?: string
}

export interface FacebookAdsConfig {
  selectedDevice?: DevicePlatform
  timeStart?: string
  genders?: number[]
  ageMinFrom?: number
  ageMinTo?: number
  ageMaxFrom?: number
  ageMaxTo?: number
  budgetFrom?: number
  budgetTo?: number
  includedLocations?: FacebookGeoLocation
  excludedLocations?: FacebookGeoLocation
}
