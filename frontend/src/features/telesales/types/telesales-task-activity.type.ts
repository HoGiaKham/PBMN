import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { TelesalesTaskStatus } from "./telesales-task-status.type"
import { UserGroupType } from "@/features/user-group/types"
import { TelesalesTaskAction } from "./telesales-task-action.type"

export interface ScheduledAction {
  id: string
  delayMs: number
  targetStatusId: string
  conditions?: {
    requireStatusUnchanged?: boolean
    [key: string]: any
  }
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
}

