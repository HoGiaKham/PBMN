import { httpRequest } from "@/lib/server"
import type { CreateGroupChannelChatDto } from "../dto/create-group-channel-chat.dto"
import type { GroupChannelChat } from "../types/group-channel-chat.type"
import type { HttpResult } from "@/lib/shared/types"

/**
 * ✅ Lấy danh sách tất cả group channel chat của user hiện tại
 * @returns Promise<GroupChannelChat[]>
 */
export async function getAllGroups(): Promise<GroupChannelChat[]> {
  return await httpRequest("/group-channel-chat/channels", { method: "GET" })
}

/**
 * ✅ Lấy chi tiết 1 group theo ID
 * @param id ID của group
 * @returns Promise<GroupChannelChat>
 */
export async function getGroupDetail(id: string): Promise<GroupChannelChat> {
  return await httpRequest(`/group-channel-chat/channels/${id}`, { method: "GET" })
}

/**
 * ✅ Tạo mới 1 group (có thể truyền sẵn danh sách channelIds)
 * @param data { name: string; channelIds?: string[] }
 * @returns GroupChannelChat đã tạo
 */
export async function createGroupChannelChat(
  data: CreateGroupChannelChatDto,
): Promise<GroupChannelChat> {
  return await httpRequest("/group-channel-chat/channels", {
    method: "POST",
    body: data,
  })
}

/**
 * ✅ Thêm nhiều channel vào group
 * @param groupId ID của group cần thêm vào
 * @param channelIds danh sách channel ID cần thêm
 * @returns GroupChannelChat sau khi thêm
 */
export async function addChannelsToGroup(
  groupId: string,
  channelIds: string[],
): Promise<GroupChannelChat> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}/add-channels`, {
    method: "POST",
    body: { channelIds },
  })
}

/**
 * ✅ Xóa nhiều channel khỏi group
 * @param groupId ID của group cần xóa khỏi
 * @param channelIds danh sách channel ID cần xóa
 * @returns object { group, removedIds, notFoundIds }
 */
export async function removeChannelsFromGroup(
  groupId: string,
  channelIds: string[],
): Promise<{
  group: GroupChannelChat
  removedIds: string[]
  notFoundIds: string[]
}> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}/remove-channels`, {
    method: "DELETE",
    body: { channelIds },
  })
}

/**
 * ✅ Cập nhật thông tin group (hiện tại chỉ hỗ trợ đổi tên)
 * @param groupId ID của group cần cập nhật
 * @param name tên mới
 * @returns GroupChannelChat sau khi cập nhật
 */
export async function updateGroupChannelChat(
  groupId: string,
  name: string,
): Promise<GroupChannelChat> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}`, {
    method: "PUT",
    body: { name },
  })
}

/**
 * ✅ Xóa toàn bộ group (theo ID)
 * @param groupId ID của group cần xóa
 * @returns HttpResult { success: boolean; message: string }
 */
export async function deleteGroupChannelChat(groupId: string): Promise<HttpResult> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}`, {
    method: "DELETE",
  })
}
