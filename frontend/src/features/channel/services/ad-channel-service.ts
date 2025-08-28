import { buildQueryParams, httpRequest } from "@/lib/server"
import { AdChannel, GetChannelsParams } from "../types"

/**
 * Lấy danh sách tài khoản quảng cáo theo tài khoản hiện tại
 */
export async function getAllAdChannels(params?: GetChannelsParams): Promise<AdChannel[]> {
  const query = buildQueryParams<GetChannelsParams>(params || {})
  return httpRequest("/ad-channels", { method: "GET", query: query })
}

/**
 * Gọi API để lấy thông tin tài khoản quảng cáo theo ID
 */
export async function getAdChannelById(id: number): Promise<AdChannel> {
  return await httpRequest(`/ad-channels/${id}`, { method: "GET" })
}
