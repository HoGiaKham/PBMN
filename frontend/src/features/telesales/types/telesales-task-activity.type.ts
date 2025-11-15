import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { TelesalesTaskStatus } from "./telesales-task-status.type"

export interface TelesalesTaskActivity extends IdentifiableEntity, TimestampedEntity {
  fromStatusId: string
  fromStatus: TelesalesTaskStatus
  toStatusId: string
  toStatus: TelesalesTaskStatus
  label?: string | null
  orderIndex: number
  isActive: boolean
}

export interface CreateTelesalesTaskActivityDto {
  fromStatusId: string
  toStatusId: string
  label?: string
  orderIndex?: number
  isActive?: boolean
}

export type UpdateTelesalesTaskActivityDto = Partial<CreateTelesalesTaskActivityDto>

