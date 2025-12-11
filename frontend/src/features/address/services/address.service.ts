import { httpRequest, buildQueryParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import type {
  Province,
  District,
  Ward,
  AddressMapping,
  FullAddressInfo,
  CreateProvinceDto,
  UpdateProvinceDto,
  CreateDistrictDto,
  UpdateDistrictDto,
  CreateWardDto,
  UpdateWardDto,
  CreateAddressMappingDto,
  MapAddressDto,
  MappedAddress,
} from "../types"
import type {
  FindAddressParams,
  FindDistrictsParams,
  FindWardsParams,
  FindMappingsParams,
  MappedAddressCache,
} from "../types/address-service.types"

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
export async function getDistricts(
  params?: FindDistrictsParams,
): Promise<PaginatedResult<District>> {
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

/**
 * Lấy mappings với pagination và filter
 */
export async function getAddressMappingsPaginated(
  params?: FindMappingsParams,
): Promise<PaginatedResult<AddressMapping>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/addresses/mappings", { method: "GET", query })
}

/**
 * Lấy tất cả mapped provinces từ cache cho provider
 * Returns: Record<internalId, MappedAddressCache>
 * Note: metadata is NOT included in cache
 */
export async function getMappedProvinces(
  provider: string,
): Promise<Record<string, MappedAddressCache>> {
  const query = buildQueryParams({ provider })
  return httpRequest("/addresses/mapped/provinces", { method: "GET", query })
}

/**
 * Lấy tất cả mapped districts từ cache cho provider và province
 * Returns: Record<internalId, MappedAddressCache>
 * Note: metadata is NOT included in cache
 */
export async function getMappedDistricts(
  provider: string,
  provinceId: string,
): Promise<Record<string, MappedAddressCache>> {
  const query = buildQueryParams({ provider, provinceId })
  return httpRequest("/addresses/mapped/districts", { method: "GET", query })
}

/**
 * Lấy tất cả mapped wards từ cache cho provider và district
 * Returns: Record<internalId, MappedAddressCache>
 * Note: metadata is NOT included in cache
 */
export async function getMappedWards(
  provider: string,
  districtId: string,
): Promise<Record<string, MappedAddressCache>> {
  const query = buildQueryParams({ provider, districtId })
  return httpRequest("/addresses/mapped/wards", { method: "GET", query })
}

/**
 * Kiểm tra mappings cho nhiều providers cùng lúc
 * Trả về map: key là provider, value là các mappings tìm được
 */
export interface CheckAddressMappingsParams {
  provinceId: string
  districtId: string
  wardId: string
  providers: string[] // Array of IntegrationProvider
}

export interface ProviderMappingResult {
  provider: string
  hasMapping: boolean
  province?: MappedAddressCache
  district?: MappedAddressCache
  ward?: MappedAddressCache
}

export async function checkAddressMappings(
  params: CheckAddressMappingsParams,
): Promise<Record<string, ProviderMappingResult>> {
  return httpRequest("/addresses/mappings/check", {
    method: "POST",
    body: params,
  })
}
