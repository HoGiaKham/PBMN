import { ScheduleType } from "./enums/schedule.type"

export interface Workflow {
  id: number
  name: string
  isRunning: boolean
  scheduleType: ScheduleType
  time?: string
  nodes: any[]
  edges: any[]
  metadata?: {
    nodes: any
    edges: any
    keys: any
    fields: any
  }
  createdBy?: number
  updatedBy?: number
  createdAt?: string
  updatedAt?: string
}
