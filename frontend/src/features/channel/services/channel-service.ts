import { httpRequest } from "@/lib";
import { Channel } from "../types";

/**
 * Lấy danh sách kênh theo tài khoản hiện tại
 */
export async function getAllChannels(): Promise<Channel[]> {
	return httpRequest(`/channels`, { method: 'GET' });
}
