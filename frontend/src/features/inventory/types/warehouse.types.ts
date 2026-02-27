import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export enum WarehouseStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
}

export interface Warehouse extends IdentifiableEntity, TimestampedEntity {
  code: string
  name: string
  address: string
  phoneNumber?: string | null
  status: WarehouseStatus
}

export interface CreateWarehouseDto {
  code: string
  name: string
  address: string
  phoneNumber?: string
  status?: WarehouseStatus
}

export type UpdateWarehouseDto = Partial<CreateWarehouseDto>