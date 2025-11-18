import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface TelesalesAction extends IdentifiableEntity, TimestampedEntity {
  code: string
  name: string
  description?: string | null
  isActive: boolean
  metadata?: Record<string, any> | null
}

export interface CreateTelesalesActionDto {
  code: string
  name: string
  description?: string
  isActive?: boolean
  metadata?: Record<string, any>
}

export type UpdateTelesalesActionDto = Partial<CreateTelesalesActionDto>

export interface GetTelesalesActionDto {
  page?: number
  limit?: number
  isActive?: boolean
}


