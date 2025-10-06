import { httpRequest } from "@/lib/server"
import { CreateGroupChannelChatDto } from "../dto/create-group-channel-chat.dto"
import { GroupChannelChat } from "../types/group-channel-chat.type"

/**
 * ✅ Lấy danh sách tất cả group channel chat
 */
export async function getAllGroups(): Promise<GroupChannelChat[]> {
  return await httpRequest("/group-channel-chat/channels", { method: "GET" })
}

/**
 * ✅ Lấy chi tiết 1 group
 */
export async function getGroupDetail(id: number): Promise<GroupChannelChat> {
  return await httpRequest(`/group-channel-chat/channels/${id}`, { method: "GET" })
}

/**
 * ✅ Tạo mới 1 group (có thể truyền sẵn danh sách channelIds)
 */
export async function createGroupChannelChat(data: CreateGroupChannelChatDto): Promise<GroupChannelChat> {
  return await httpRequest("/group-channel-chat/channels", {
    method: "POST",
    body: data,
  })
}

/**
 * ✅ Thêm 1 channel vào group
 */
export async function addChannelToGroup(groupId: number, channelId: number): Promise<GroupChannelChat> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}/add-channel/${channelId}`, {
    method: "POST",
  })
}

/**
 * ✅ Xóa 1 channel khỏi group
 */
export async function removeChannelFromGroup(groupId: number, channelId: number): Promise<GroupChannelChat> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}/remove-channel/${channelId}`, {
    method: "DELETE",
  })
}

/**
 * ✅ Clear toàn bộ channel trong group
 */
export async function clearChannelsInGroup(groupId: number): Promise<GroupChannelChat> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}/clear-channels`, {
    method: "DELETE",
  })
}

/**
 * ✅ Xóa toàn bộ group
 */
export async function deleteGroup(groupId: number): Promise<void> {
  return await httpRequest(`/group-channel-chat/channels/${groupId}`, {
    method: "DELETE",
  })
}
