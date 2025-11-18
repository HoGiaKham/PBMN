import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { TelesalesTaskStatus } from "./telesales-task-status.type"
import { UserGroupType } from "@/features/user-group/types"
import { TelesalesAction } from "./telesales-action.type"

export interface ScheduledAction {
  id: string
  delayMs: number
  targetStatusId: string
  conditions?: {
    requireStatusUnchanged?: boolean
    [key: string]: any
  }
  isActive?: boolean
  description?: string
}

export type TelesalesTaskActivityMetadata = {
  allowedGroupTypes?: UserGroupType[]
  behavior?: {
    type: "complete" | "scheduler"
    description?: string
  }
  scheduledActions?: ScheduledAction[]
} | null

export interface TelesalesTaskActivity extends IdentifiableEntity, TimestampedEntity {
  fromStatusId: string | null
  fromStatus?: TelesalesTaskStatus | null
  toStatusId: string
  toStatus: TelesalesTaskStatus
  actionId: string
  action?: TelesalesAction | null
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

