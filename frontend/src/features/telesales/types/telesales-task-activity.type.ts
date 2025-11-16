import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { TelesalesTaskStatus } from "./telesales-task-status.type"

export interface TelesalesTaskActivity extends IdentifiableEntity, TimestampedEntity {
  fromStatusId: string
  fromStatus: TelesalesTaskStatus
  toStatusId: string
  toStatus: TelesalesTaskStatus
  label?: string | null
  action?: string | null
  orderIndex: number
  isActive: boolean
  metadata?: Record<string, any> | null
}

export interface CreateTelesalesTaskActivityDto {
  fromStatusId: string
  toStatusId: string
  label?: string
  action?: string
  orderIndex?: number
  isActive?: boolean
  metadata?: Record<string, any>
}

export type UpdateTelesalesTaskActivityDto = Partial<CreateTelesalesTaskActivityDto>

