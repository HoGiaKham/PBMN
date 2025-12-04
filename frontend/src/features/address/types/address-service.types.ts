import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import { AddressType } from "./address-type.enum"

/**
 * Params để tìm kiếm address
 */
export interface FindAddressParams {
  page?: number
  limit?: number
  search?: string
  includeMappings?: boolean
}

/**
 * Params để tìm kiếm districts
 */
export interface FindDistrictsParams extends FindAddressParams {
  provinceId?: string
}

/**
 * Params để tìm kiếm wards
 */
export interface FindWardsParams extends FindAddressParams {
  districtId?: string
}

/**
 * Params để tìm kiếm mappings
 */
export interface FindMappingsParams {
  page?: number
  limit?: number
  provider?: IntegrationProvider
  addressType?: AddressType
  provinceId?: string
  districtId?: string
  wardId?: string
  search?: string
}

/**
 * Legacy interfaces for backward compatibility
 */
export interface AddressProvince {
  id: string
  name: string
  code: string | null
}

export interface AddressDistrict {
  id: string
  name: string
  code: string | null
  provinceId: string | null
}

export interface AddressWard {
  id: string
  name: string
  code: string | null
  districtId: string | null
}

/**
 * Mapped address từ cache (dùng cho dropdown)
 */
export interface MappedAddressCache {
  id: string
  internalId: string
  providerAddressId: string
  providerAddressName: string
  addressType: string
  provider: string
}

