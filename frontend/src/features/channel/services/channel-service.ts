import { buildQueryParams, httpRequest } from '@/lib/server'
import { Channel, GetChannelsParams } from '../types'
import { AllowedChannelDto } from '../dto/allowed-channel.dto'

/**
 * Lấy danh sách kênh theo tài khoản hiện tại
 */
export async function getAllChannels(params?: GetChannelsParams): Promise<Channel[]> {
  const query = buildQueryParams<GetChannelsParams>(params || {})
  return httpRequest('/channels', { method: 'GET', query: query })
}

/**
 * Gọi API để lấy thông tin channel theo ID
 */
export async function getChannelById(id: string | number): Promise<Channel> {
  return await httpRequest(`/channels/${id}`, { method: 'GET' })
}

/**
 * Lấy danh sách channels mà ad channel có thể tương tác
 */
export async function getAllowedChannels(
  accountId: number,
  adChannelId: number,
): Promise<AllowedChannelDto[]> {
  const query = buildQueryParams({ accountId, adChannelId })
  return await httpRequest(`/channels/allowed`, { method: 'GET', query })
}
