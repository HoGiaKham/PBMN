import { buildQueryParams, httpRequest } from "@/lib";
import { Channel, GetChannelsParams } from "../types";

/**
 * Lấy danh sách kênh theo tài khoản hiện tại
 */
export async function getAllChannels(params?: GetChannelsParams): Promise<Channel[]> {
	const query = buildQueryParams<GetChannelsParams>(params || {});
	return httpRequest('/channels', { method: 'GET', query: query });
}
