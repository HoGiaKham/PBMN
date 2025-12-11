import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { AddressMapping } from "./mapping.types"

export interface Ward extends IdentifiableEntity, TimestampedEntity {
  name: string
  code: string | null
  districtId: string | null
  district?: {
    id: string
    name: string
    code: string | null
    provinceId: string | null
  }
  mappings?: AddressMapping[]
}

export interface CreateWardDto {
  name: string
  code: string
  districtId: string
}

export interface UpdateWardDto {
  name?: string
  code?: string
  districtId?: string
}
