import { httpRequest } from "@/lib/server"
import {
  CreateQuickReplyTemplateDto,
  UpdateQuickReplyTemplateDto,
} from "../dto/quick-reply-template.dto"
import { QuickReplyTemplate } from "../types/quick-reply-template.type"

/**
 * Lấy templates theo channelId
 */
export const getQuickReplyTemplatesByChannelId = async (
  channelId: number,
): Promise<QuickReplyTemplate[]> => {
  return httpRequest(`/quick-reply-templates?channelId=${channelId}`, {
    method: "GET",
  })
}

/**
 * Lấy templates theo nhiều channelIds (cho group chat)
 */
export const getQuickReplyTemplatesByChannelIds = async (
  channelIds: number[],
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
  sourceChannelId: number
  templateIds: string[]
  destinationChannelIds: number[]
  replaceExisting: boolean
  syncExact: boolean
}

export interface SyncTemplatesResponse {
  success: boolean
  summary: {
    sourceChannel: number
    destinationChannels: number[]
    totalTemplatesProcessed: number
    created: number
    topicsCreated: number
  }
  details: Array<{
    channelId: number
    created: number
    topicsCreated: number
    templates: Array<{
      originalId: string
      newId: string
      topicName?: string
    }>
  }>
}

export const syncTemplates = async (dto: SyncTemplatesDto): Promise<SyncTemplatesResponse> => {
  return httpRequest("/quick-reply-templates/sync", {
    method: "POST",
    body: dto,
  })
}
