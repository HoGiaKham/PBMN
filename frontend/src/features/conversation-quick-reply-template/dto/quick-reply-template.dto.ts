export interface CreateTemplateMessageDto {
  text?: string
  attachmentUrl?: string
  attachmentType?: string
  attachmentName?: string
  attachmentMimeType?: string
  attachmentSize?: number
  order: number
}

export interface UpdateTemplateMessageDto {
  text?: string
  attachmentUrl?: string
  attachmentType?: string
  attachmentName?: string
  attachmentMimeType?: string
  attachmentSize?: number
  order?: number
}

export interface CreateQuickReplyTemplateDto {
  channelId: number
  topicId?: string
  isActive?: boolean
  order?: number
  messages: CreateTemplateMessageDto[]
}

export interface UpdateQuickReplyTemplateDto {
  topicId?: string | null
  isActive?: boolean
  order?: number
  messages?: UpdateTemplateMessageDto[]
}
