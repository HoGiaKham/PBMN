import { httpRequest } from "@/lib/server"
import type {
  CreateQuickReplyTemplateDto,
  UpdateQuickReplyTemplateDto,
} from "../dto/quick-reply-template.dto"
import type { QuickReplyTemplate } from "../types/quick-reply-template.type"

/**
 * Lấy templates theo channelId
 */
export const getQuickReplyTemplatesByChannelId = async (
  channelId: string,
): Promise<QuickReplyTemplate[]> => {
  return httpRequest(`/quick-reply-templates?channelId=${channelId}`, {
    method: "GET",
  })
}

/**
 * Lấy templates theo nhiều channelIds (cho group chat)
 */
export const getQuickReplyTemplatesByChannelIds = async (
  channelIds: string[],
): Promise<QuickReplyTemplate[]> => {
  return httpRequest(`/quick-reply-templates?channelIds=${channelIds.join(",")}`, {
    method: "GET",
  })
}

export const getQuickReplyTemplateById = async (id: string): Promise<QuickReplyTemplate> => {
  return httpRequest(`/quick-reply-templates/${id}`, {
    method: "GET",
  })
}

export const createQuickReplyTemplate = async (
  dto: CreateQuickReplyTemplateDto,
): Promise<QuickReplyTemplate> => {
  return httpRequest("/quick-reply-templates", {
    method: "POST",
    body: dto,
  })
}

export const updateQuickReplyTemplate = async (
  id: string,
  dto: UpdateQuickReplyTemplateDto,
): Promise<QuickReplyTemplate> => {
  return httpRequest(`/quick-reply-templates/${id}`, {
    method: "PUT",
    body: dto,
  })
}

export const deleteQuickReplyTemplate = async (id: string): Promise<{ success: boolean }> => {
  return httpRequest(`/quick-reply-templates/${id}`, {
    method: "DELETE",
  })
}

/**
 * Đồng bộ templates từ channel nguồn sang các channel đích
 */
export interface SyncTemplatesDto {
  sourceChannelId: string
  templateIds: string[]
  destinationChannelIds: string[]
  replaceExisting: boolean
  syncExact: boolean
}

export interface SyncTemplatesResponse {
  success: boolean
  summary: {
    sourceChannel: string
    destinationChannels: string[]
    totalTemplatesProcessed: number
    created: number
    topicsCreated: number
  }
  details: Array<{
    channelId: string
    created: number
    topicsCreated: number
  }>
}

export const syncTemplates = async (dto: SyncTemplatesDto): Promise<SyncTemplatesResponse> => {
  return httpRequest("/quick-reply-templates/sync", {
    method: "POST",
    body: dto,
  })
}
