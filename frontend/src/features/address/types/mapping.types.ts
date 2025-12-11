import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import { AddressType } from "./address-type.enum"

export interface AddressMapping extends IdentifiableEntity, TimestampedEntity {
  addressType: AddressType
  internalId: string
  provider: IntegrationProvider
  providerAddressId: string
  providerAddressName?: string | null
  metadata?: Record<string, any> | null
  // Fields từ join với address tables
  internalAddressName?: string | null
  internalAddressCode?: string | null
}

export interface FullAddressInfo {
  province: {
    id: string
    name: string
    code: string
  }
  district: {
    id: string
    name: string
    code: string
  }
  ward: {
    id: string
    name: string
    code: string
  }
  mappings: Record<IntegrationProvider, MappedAddress | null>
}

export interface MappedAddress {
  provinceId: string
  districtId: string
  wardId: string
  provinceName?: string
  districtName?: string
  wardName?: string
}

export interface CreateAddressMappingDto {
  addressType: AddressType
  internalId: string
  provider: IntegrationProvider
  providerAddressId: string
  providerAddressName?: string
  metadata?: Record<string, any>
}

export interface MapAddressDto {
  provinceId: string
  districtId: string
  wardId: string
  provider: IntegrationProvider
}
