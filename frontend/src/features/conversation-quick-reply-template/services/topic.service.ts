import { httpRequest } from "@/lib/server"
import { QuickReplyTemplateTopic } from "../types/quick-reply-template.type"

export interface CreateTopicDto {
  name: string
  color?: string
  channelId: number
}

export interface UpdateTopicDto {
  name?: string
  color?: string
}

/**
 * Lấy topics theo channelId
 */
export async function getTopicsByChannelId(channelId: number): Promise<QuickReplyTemplateTopic[]> {
  return httpRequest(`/quick-reply-templates/topics?channelId=${channelId}`, { method: "GET" })
}

/**
 * Lấy topics theo nhiều channelIds
 */
export async function getTopicsByChannelIds(
  channelIds: number[],
): Promise<QuickReplyTemplateTopic[]> {
  return httpRequest(`/quick-reply-templates/topics?channelIds=${channelIds.join(",")}`, {
    method: "GET",
  })
}

/**
 * Tạo topic mới
 */
export async function createTopic(dto: CreateTopicDto): Promise<QuickReplyTemplateTopic> {
  return httpRequest("/quick-reply-templates/topics", {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật topic
 */
export async function updateTopic(
  id: string,
  dto: UpdateTopicDto,
): Promise<QuickReplyTemplateTopic> {
  return httpRequest(`/quick-reply-templates/topics/${id}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa topic
 */
export async function deleteTopic(id: string): Promise<{ success: boolean }> {
  return httpRequest(`/quick-reply-templates/topics/${id}`, {
    method: "DELETE",
  })
}
