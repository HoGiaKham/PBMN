import { httpRequest } from "@/lib/server"
import {
  CreateQuickReplyTemplateDto,
  UpdateQuickReplyTemplateDto,
} from "../dto/quick-reply-template.dto"
import { QuickReplyTemplate } from "../types/quick-reply-template.type"

export const getQuickReplyTemplates = async (
  page: number = 1,
  limit: number = 20,
): Promise<{ data: QuickReplyTemplate[]; total: number }> => {
  return httpRequest(`/conversation-quick-reply-templates?page=${page}&limit=${limit}`, {
    method: "GET",
  })
}

export const getQuickReplyTemplateById = async (id: string): Promise<QuickReplyTemplate> => {
  return httpRequest(`/conversation-quick-reply-templates/${id}`, {
    method: "GET",
  })
}

export const getMyQuickReplyTemplates = async (): Promise<QuickReplyTemplate[]> => {
  return httpRequest("/conversation-quick-reply-templates/my", {
    method: "GET",
  })
}

export const createQuickReplyTemplate = async (
  dto: CreateQuickReplyTemplateDto,
): Promise<QuickReplyTemplate> => {
  return httpRequest("/conversation-quick-reply-templates", {
    method: "POST",
    body: dto,
  })
}

export const updateQuickReplyTemplate = async (
  id: string,
  dto: UpdateQuickReplyTemplateDto,
): Promise<QuickReplyTemplate> => {
  return httpRequest(`/conversation-quick-reply-templates/${id}`, {
    method: "PUT",
    body: dto,
  })
}

export const deleteQuickReplyTemplate = async (id: string): Promise<{ success: boolean }> => {
  return httpRequest(`/conversation-quick-reply-templates/${id}`, {
    method: "DELETE",
  })
}
