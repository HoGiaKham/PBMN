import { httpRequest } from "@/lib/server"
import { Tag, CreateTagDto, UpdateTagDto, AssignTagDto } from "../types/tag.types"

/**
 * Lấy tags theo channelId
 */
export async function getTagsByChannelId(channelId: number): Promise<Tag[]> {
  return httpRequest(`/conversation-tags/tags?channelId=${channelId}`, { method: "GET" })
}

/**
 * Lấy tags theo nhiều channelIds (cho group chat)
 */
export async function getTagsByChannelIds(channelIds: number[]): Promise<Tag[]> {
  return httpRequest(`/conversation-tags/tags?channelIds=${channelIds.join(",")}`, {
    method: "GET",
  })
}

/**
 * Lấy tất cả tags (deprecated - use getTagsByChannelId)
 * @deprecated Use getTagsByChannelId instead
 */
export async function getAllTags(): Promise<Tag[]> {
  return httpRequest("/conversation-tags/tags", { method: "GET" })
}

/**
 * Tạo tag mới
 */
export async function createTag(dto: CreateTagDto): Promise<Tag> {
  return httpRequest("/conversation-tags/tags", {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật tag
 */
export async function updateTag(id: number, dto: UpdateTagDto): Promise<Tag> {
  return httpRequest(`/conversation-tags/tags/${id}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa tag
 */
export async function deleteTag(id: number): Promise<{ success: boolean }> {
  return httpRequest(`/conversation-tags/tags/${id}`, {
    method: "DELETE",
  })
}

/**
 * Lấy tags của một conversation
 */
export async function getConversationTags(conversationId: number): Promise<Tag[]> {
  return httpRequest(`/conversation-tags/${conversationId}`, {
    method: "GET",
  })
}

/**
 * Gắn tag vào conversation
 */
export async function assignTag(dto: AssignTagDto): Promise<Tag> {
  return httpRequest("/conversation-tags/assign", {
    method: "POST",
    body: dto,
  })
}

/**
 * Gỡ tag khỏi conversation
 */
export async function unassignTag(
  conversationId: number,
  tagId: number,
): Promise<{ success: boolean }> {
  return httpRequest(`/conversation-tags/${conversationId}/tags/${tagId}`, {
    method: "DELETE",
  })
}

/**
 * Đồng bộ tags từ channel nguồn sang các channel đích
 */
export interface SyncTagsDto {
  sourceChannelId: number
  tagIds: number[]
  destinationChannelIds: number[]
  replaceExisting: boolean
  syncExact: boolean
}

export interface SyncTagsResponse {
  success: boolean
  summary: {
    sourceChannel: number
    destinationChannels: number[]
    totalTagsProcessed: number
    created: number
    updated: number
    skipped: number
  }
  details: Array<{
    channelId: number
    created: number
    updated: number
    skipped: number
    tags: Array<{
      name: string
      action: "created" | "updated" | "skipped"
    }>
  }>
}

export async function syncTags(dto: SyncTagsDto): Promise<SyncTagsResponse> {
  return httpRequest("/conversation-tags/sync", {
    method: "POST",
    body: dto,
  })
}
