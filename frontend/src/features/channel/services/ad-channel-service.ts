import { buildQueryParams, httpRequest } from "@/lib/server"
import { AdChannel, GetChannelsParams, AccountAdChannelRole } from "../types"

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

/**
 * Lấy danh sách users có kết nối với adChannel
 */
export interface UserWithAdChannels {
  id: number
  fullName: string
  adChannelIds: number[]
}

export async function getUsersWithAdChannels(
  params?: GetChannelsParams,
): Promise<UserWithAdChannels[]> {
  const query = buildQueryParams<GetChannelsParams>(params || {})
  return httpRequest("/ad-channels/users-with-channels", { method: "GET", query: query })
}

/**
 * Lấy danh sách adChannels có user kết nối đến
 */
export interface AdChannelWithUsers {
  id: number
  adProviderId: string
  adProviderName: string
}

export async function getAdChannelsWithUsers(
  params?: GetChannelsParams,
): Promise<AdChannelWithUsers[]> {
  const query = buildQueryParams<GetChannelsParams>(params || {})
  return httpRequest("/ad-channels/channels-with-users", { method: "GET", query: query })
}

export interface UpdateAccountAdChannelRolesPayload {
  accountAdChannelIds: number[]
  role: AccountAdChannelRole
  assign: boolean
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
export async function getAdChannelById(id: number): Promise<AdChannel> {
  return await httpRequest(`/ad-channels/${id}`, { method: "GET" })
}
