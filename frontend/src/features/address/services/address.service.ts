import { httpRequest, buildQueryParams } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import type {
  Province,
  District,
  Ward,
  AddressMapping,
  FullAddressInfo,
  MappedAddress,
  AddressType,
  CreateProvinceDto,
  UpdateProvinceDto,
  CreateDistrictDto,
  UpdateDistrictDto,
  CreateWardDto,
  UpdateWardDto,
  CreateAddressMappingDto,
  MapAddressDto,
} from "../types"

export interface FindAddressParams {
  page?: number
  limit?: number
  search?: string
  includeMappings?: boolean
}

export interface FindDistrictsParams extends FindAddressParams {
  provinceId?: string
}

export interface FindWardsParams extends FindAddressParams {
  districtId?: string
}

// Legacy interfaces for backward compatibility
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
 * Lấy tất cả provinces (legacy - không có pagination)
 */
export async function getAllProvinces(): Promise<Province[]> {
  return httpRequest("/addresses/provinces", { method: "GET" })
}

/**
 * Lấy provinces với pagination, search và mappings
 */
export async function getProvinces(params?: FindAddressParams): Promise<PaginatedResult<Province>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/addresses/provinces", { method: "GET", query })
}

/**
 * Tạo province mới
 */
export async function createProvince(dto: CreateProvinceDto): Promise<Province> {
  return httpRequest("/addresses/provinces", { method: "POST", body: dto })
}

/**
 * Cập nhật province
 */
export async function updateProvince(id: string, dto: UpdateProvinceDto): Promise<void> {
  return httpRequest(`/addresses/provinces/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa province
 */
export async function deleteProvince(id: string): Promise<void> {
  return httpRequest(`/addresses/provinces/${id}`, { method: "DELETE" })
}

/**
 * Lấy tất cả districts (legacy - không có pagination)
 */
export async function getAllDistricts(provinceId?: string): Promise<District[]> {
  const query = provinceId ? buildQueryParams({ provinceId }) : undefined
  return httpRequest("/addresses/districts", { method: "GET", query })
}

/**
 * Lấy districts với pagination, search và mappings
 */
export async function getDistricts(params?: FindDistrictsParams): Promise<PaginatedResult<District>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/addresses/districts", { method: "GET", query })
}

/**
 * Tạo district mới
 */
export async function createDistrict(dto: CreateDistrictDto): Promise<District> {
  return httpRequest("/addresses/districts", { method: "POST", body: dto })
}

/**
 * Cập nhật district
 */
export async function updateDistrict(id: string, dto: UpdateDistrictDto): Promise<void> {
  return httpRequest(`/addresses/districts/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa district
 */
export async function deleteDistrict(id: string): Promise<void> {
  return httpRequest(`/addresses/districts/${id}`, { method: "DELETE" })
}

/**
 * Lấy tất cả wards (legacy - không có pagination)
 */
export async function getAllWards(districtId?: string): Promise<Ward[]> {
  const query = districtId ? buildQueryParams({ districtId }) : undefined
  return httpRequest("/addresses/wards", { method: "GET", query })
}

/**
 * Lấy wards với pagination, search và mappings
 */
export async function getWards(params?: FindWardsParams): Promise<PaginatedResult<Ward>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/addresses/wards", { method: "GET", query })
}

/**
 * Tạo ward mới
 */
export async function createWard(dto: CreateWardDto): Promise<Ward> {
  return httpRequest("/addresses/wards", { method: "POST", body: dto })
}

/**
 * Cập nhật ward
 */
export async function updateWard(id: string, dto: UpdateWardDto): Promise<void> {
  return httpRequest(`/addresses/wards/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa ward
 */
export async function deleteWard(id: string): Promise<void> {
  return httpRequest(`/addresses/wards/${id}`, { method: "DELETE" })
}

/**
 * Tạo address mapping
 */
export async function createAddressMapping(dto: CreateAddressMappingDto): Promise<AddressMapping> {
  return httpRequest("/addresses/mappings", { method: "POST", body: dto })
}

/**
 * Map address sang provider
 */
export async function mapAddress(dto: MapAddressDto): Promise<MappedAddress> {
  return httpRequest("/addresses/map", { method: "POST", body: dto })
}

/**
 * Lấy thông tin địa chỉ đầy đủ bao gồm mappings
 */
export async function getFullAddressInfo(
  provinceId: string,
  districtId: string,
  wardId: string,
): Promise<FullAddressInfo> {
  const query = buildQueryParams({ provinceId, districtId, wardId })
  return httpRequest("/addresses/info", { method: "GET", query })
}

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
 * Lấy mappings với pagination và filter
 */
export async function getAddressMappingsPaginated(
  params?: FindMappingsParams,
): Promise<PaginatedResult<AddressMapping>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/addresses/mappings", { method: "GET", query })
}
