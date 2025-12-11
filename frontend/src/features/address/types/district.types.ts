import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { AddressMapping } from "./mapping.types"

export interface District extends IdentifiableEntity, TimestampedEntity {
  name: string
  code: string | null
  provinceId: string | null
  province?: {
    id: string
    name: string
    code: string | null
  }
  wards?: Array<{
    id: string
    name: string
    code: string | null
    districtId: string | null
  }>
  mappings?: AddressMapping[]
}

export interface CreateDistrictDto {
  name: string
  code: string
  provinceId: string
}

export interface UpdateDistrictDto {
  name?: string
  code?: string
  provinceId?: string
}
