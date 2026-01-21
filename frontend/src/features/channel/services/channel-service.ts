import { buildQueryParams, httpRequest } from "@/lib/server"
import type { Channel, GetChannelsParams } from "../types"
import type { AllowedChannelDto } from "../dto/allowed-channel.dto"
import type { ChannelSettingsDto } from "../types/channel-settings.type"
import type { HttpResult } from "@/lib/shared/types"
import type { ManagedChannelDto } from "@/features/telesales/types"

/**
 * Lấy danh sách kênh theo tài khoản hiện tại
 */
export async function getAllChannels(params?: GetChannelsParams): Promise<Channel[]> {
  const query = buildQueryParams<GetChannelsParams>(params || {})
  return httpRequest("/channels", { method: "GET", query: query })
}

/**
 * Gọi API để lấy thông tin channel theo ID
 */
export async function getChannelById(id: string | number): Promise<Channel> {
  return await httpRequest(`/channels/${id}`, { method: "GET" })
}

/**
 * Lấy danh sách channels mà ad channel có thể tương tác
 */
export async function getAllowedChannels(
  accountId: string,
  adChannelId: string,
): Promise<AllowedChannelDto[]> {
  const query = buildQueryParams({ accountId, adChannelId })
  return await httpRequest(`/channels/allowed`, { method: "GET", query })
}

/**
 * Lấy settings cho nhiều channels
 * Response: Record<channelId, settings> để access O(1)
 *
 * Notes:
 * - Có cache 5 phút cho mỗi channel
 * - Nên gọi với batch tối đa 20 channelIds mỗi lần
 */
export async function getChannelSettings(
  channelIds: string[],
): Promise<Record<string, ChannelSettingsDto>> {
  const response = await httpRequest<{ settings: Record<string, ChannelSettingsDto> }>(
    "/channels/settings",
    {
      method: "POST",
      body: { channelIds },
    },
  )
  return response.settings
}

/**
 * Lấy settings cho nhiều channels với batch loading
 * Tự động chia nhỏ thành các batch 20 ids để tối ưu performance
 */
export async function getChannelSettingsBatch(
  channelIds: string[],
): Promise<Record<string, ChannelSettingsDto>> {
  if (channelIds.length === 0) {
    return {}
  }

  const BATCH_SIZE = 20
  const batches: string[][] = []

  // Chia thành các batch
  for (let i = 0; i < channelIds.length; i += BATCH_SIZE) {
    batches.push(channelIds.slice(i, i + BATCH_SIZE))
  }

  // Gọi parallel cho tất cả batches
  const results = await Promise.all(batches.map((batch) => getChannelSettings(batch)))

  // Merge tất cả results
  return results.reduce((acc, result) => ({ ...acc, ...result }), {})
}

export async function updateAccountChannelRoles(
  payload: import("../types").UpdateAccountChannelRolesPayload,
): Promise<{ updated: number }> {
  return httpRequest("/channels/account-channels/roles", {
    method: "PATCH",
    body: payload,
  })
}

/**
 * Toggle block/unblock user trong channel
 */
export async function toggleBlockUser(channelId: string, psid: string): Promise<HttpResult> {
  return httpRequest(`/channels/${channelId}/toggle-block-user`, {
    method: "POST",
    body: { psid },
  })
}

export async function getMyManagedChannels(): Promise<ManagedChannelDto[]> {
  return httpRequest(`/telesales-flow-assignments/my-managed-channels`, { method: "GET" })
}

export async function getChannelConnectedUsers(channelId: string): Promise<any[]> {
  return httpRequest(`/channels/${channelId}/connected-users`, { 
    method: "GET" 
  })
}

export async function transferChannelOwner(channelId: string, newOwnerId: string): Promise<any> {
  return httpRequest(`/channels/${channelId}/transfer-owner`, {
    method: "POST",
    body: { newOwnerId }
  })
}
