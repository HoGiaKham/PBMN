import { buildQueryParams, httpRequest } from "@/lib/server"
import type { AdChannel, GetChannelsParams, UpdateAccountAdChannelRolesPayload } from "../types"

/**
 * Lấy danh sách tài khoản quảng cáo theo tài khoản hiện tại
 */
export async function getAllAdChannels(params?: GetChannelsParams): Promise<AdChannel[]> {
  const query = buildQueryParams<GetChannelsParams>(params || {})
  return httpRequest("/ad-channels", { method: "GET", query: query })
}

/**
 * Lấy tất cả danh sách tài khoản quảng cáo không filter theo userId
 */
export async function getAllAdChannelsWithoutUserFilter(
  params?: GetChannelsParams,
): Promise<AdChannel[]> {
  const query = buildQueryParams<GetChannelsParams>(params || {})
  return httpRequest("/ad-channels/all", { method: "GET", query: query })
}

export async function updateAccountAdChannelRoles(
  payload: UpdateAccountAdChannelRolesPayload,
): Promise<{ updated: number }> {
  return httpRequest("/ad-channels/account-channels/roles", {
    method: "PATCH",
    body: payload,
  })
}

/**
 * Gọi API để lấy thông tin tài khoản quảng cáo theo ID
 */
export async function getAdChannelById(id: string): Promise<AdChannel> {
  return await httpRequest(`/ad-channels/${id}`, { method: "GET" })
}
