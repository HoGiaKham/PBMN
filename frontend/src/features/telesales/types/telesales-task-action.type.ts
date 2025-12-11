import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface TelesalesTaskAction extends IdentifiableEntity, TimestampedEntity {
  code: string
  label: string
  description?: string | null
  isActive: boolean
  metadata?: Record<string, any> | null
}

export interface CreateTelesalesTaskActionDto {
  code?: string // Tự động generate từ label nếu không có
  label: string // Tên hiển thị - dùng để generate code
  description?: string
  isActive?: boolean
  metadata?: Record<string, any>
}

export type UpdateTelesalesTaskActionDto = Partial<CreateTelesalesTaskActionDto>

export interface GetTelesalesTaskActionDto {
  page?: number
  limit?: number
  isActive?: boolean
}
