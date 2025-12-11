import { httpRequest } from "@/lib/server"
import type { Tag, CreateTagDto, UpdateTagDto, AssignTagDto } from "../types/tag.types"

/**
 * Lấy tags theo channelId
 */
export async function getTagsByChannelId(channelId: string): Promise<Tag[]> {
  return httpRequest(`/conversation-tags/tags?channelId=${channelId}`, { method: "GET" })
}

/**
 * Lấy tags theo nhiều channelIds (cho group chat)
 */
export async function getTagsByChannelIds(channelIds: string[]): Promise<Tag[]> {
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
export async function updateTag(id: string, dto: UpdateTagDto): Promise<Tag> {
  return httpRequest(`/conversation-tags/tags/${id}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa tag
 */
export async function deleteTag(id: string): Promise<{ success: boolean }> {
  return httpRequest(`/conversation-tags/tags/${id}`, {
    method: "DELETE",
  })
}

/**
 * Lấy tags của một conversation
 */
export async function getConversationTags(conversationId: string): Promise<Tag[]> {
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
  conversationId: string,
  tagId: string,
): Promise<{ success: boolean }> {
  return httpRequest(`/conversation-tags/${conversationId}/tags/${tagId}`, {
    method: "DELETE",
  })
}

/**
 * Đồng bộ tags từ channel nguồn sang các channel đích
 */
export interface SyncTagsDto {
  sourceChannelId: string
  tagIds: string[]
  destinationChannelIds: string[]
  replaceExisting: boolean
  syncExact: boolean
}

export interface SyncTagsResponse {
  success: boolean
  summary: {
    sourceChannel: string
    destinationChannels: string[]
    totalTagsProcessed: number
    created: number
    updated: number
    skipped: number
  }
  details: Array<{
    channelId: string
    created: number
    updated: number
    skipped: number
  }>
}

export async function syncTags(dto: SyncTagsDto): Promise<SyncTagsResponse> {
  return httpRequest("/conversation-tags/sync", {
    method: "POST",
    body: dto,
  })
}
