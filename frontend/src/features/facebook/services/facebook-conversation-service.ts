import { httpRequest } from "@/lib";
import { FacebookConversation } from "../types";

/**
 * Lấy danh sách hội thoại theo channelId
 */
export async function getFacebookConversations(channelId: number): Promise<FacebookConversation[]> {
  return await httpRequest(`/facebook/conversations/${channelId}`, { method: 'GET' });
}