import { httpRequest, buildQueryParams } from "@/lib/server"
import type {
  BlacklistPhone,
  CreateBlacklistPhoneDto,
  UpdateBlacklistPhoneDto,
  GetBlacklistPhonesParams,
} from "../types/blacklist-phone.types"
import type { PaginatedResult } from "@/lib/shared/types"

/**
 * Lấy danh sách BlacklistPhones
 */
export async function getAllBlacklistPhones(
  params?: GetBlacklistPhonesParams,
): Promise<PaginatedResult<BlacklistPhone>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/blacklist-phones", { method: "GET", query })
}

/**
 * Tạo BlacklistPhone mới
 */
export async function createBlacklistPhone(dto: CreateBlacklistPhoneDto): Promise<BlacklistPhone> {
  return httpRequest("/blacklist-phones", { method: "POST", body: dto })
}

/**
 * Cập nhật BlacklistPhone
 */
export async function updateBlacklistPhone(
  id: string,
  dto: UpdateBlacklistPhoneDto,
): Promise<BlacklistPhone> {
  return httpRequest(`/blacklist-phones/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa BlacklistPhone
 */
export async function deleteBlacklistPhone(id: string): Promise<void> {
  return httpRequest(`/blacklist-phones/${id}`, { method: "DELETE" })
}
