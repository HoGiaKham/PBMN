import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface TelesalesTaskStatus extends IdentifiableEntity, TimestampedEntity {
  code: string
  label: string
  description?: string | null
  action?: string | null
  orderIndex: number
  isActive: boolean
  metadata?: Record<string, any> | null
}

export interface CreateTelesalesTaskStatusDto {
  code?: string // Tự động generate từ label nếu không có
  label: string // Tên hiển thị - dùng để generate code
  description?: string
  action?: string
  orderIndex?: number
  isActive?: boolean
  metadata?: Record<string, any>
}

export type UpdateTelesalesTaskStatusDto = Partial<CreateTelesalesTaskStatusDto>

export interface GetTelesalesTaskStatusDto {
  page?: number
  limit?: number
  isActive?: boolean
}

