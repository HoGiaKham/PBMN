import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { TelesalesTaskStatus } from "./telesales-task-status.type"
import { UserGroupType } from "@/features/user-group/types"
import type { TelesalesTaskAction } from "./telesales-task-action.type"

export type ScheduledAction = TimeBasedScheduledAction | OrderStatusBasedScheduledAction

export interface TimeBasedScheduledAction {
  type: "time"
  id: string
  delayMs: number
  targetStatusId: string
  conditions?: {
    requireStatusUnchanged?: boolean
  }
  isActive?: boolean
}

export interface OrderStatusBasedScheduledAction {
  type: "order_status"
  id: string
  targetStatusId: string
  orderStatuses: string[]
  isActive?: boolean
}

export type TelesalesTaskActivityMetadata = {
  allowedGroupTypes?: UserGroupType[]
  isCompleteAction?: boolean
  scheduledActions?: ScheduledAction[]
} | null

export interface TelesalesTaskActivity extends IdentifiableEntity, TimestampedEntity {
  fromStatusId: string | null
  fromStatus?: TelesalesTaskStatus | null
  toStatusId: string
  toStatus: TelesalesTaskStatus
  actionId: string
  action?: TelesalesTaskAction | null
  isActive: boolean
  metadata?: TelesalesTaskActivityMetadata
}

export interface CreateTelesalesTaskActivityDto {
  fromStatusId?: string | null
  toStatusId: string
  actionId: string
  isActive?: boolean
  metadata?: TelesalesTaskActivityMetadata
}

export type UpdateTelesalesTaskActivityDto = Partial<CreateTelesalesTaskActivityDto>

export interface GetTelesalesTaskActivityDto {
  page?: number
  limit?: number
  isActive?: boolean
  fromStatusId?: string | null
}
