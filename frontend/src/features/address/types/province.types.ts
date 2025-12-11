import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { AddressMapping } from "./mapping.types"

export interface Province extends IdentifiableEntity, TimestampedEntity {
  name: string
  code: string | null
  districts?: Array<{
    id: string
    name: string
    code: string | null
    provinceId: string | null
  }>
  mappings?: AddressMapping[]
}

export interface CreateProvinceDto {
  name: string
  code: string
}

export interface UpdateProvinceDto {
  name?: string
  code?: string
}
