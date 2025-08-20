import { buildQueryParams, httpRequest } from '@/lib/server'
import { Channel, GetChannelsParams } from '../types'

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
