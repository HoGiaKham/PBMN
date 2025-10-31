/**
 * Attachment structure - phù hợp với Facebook Send API
 */
export interface MessageAttachmentDto {
  id:  number // ID Upload file
  attachmentId?: string // Facebook attachment ID
  type: "image" | "video" | "audio" | "file"
  url?: string // URL để preview (optional)
  previewImage?: string // URL để preview (optional)
  name?: string // Tên file (optional)
  mimeType?: string // MIME type (optional)
  size?: number // Kích thước bytes (optional)
}

export interface CreateTemplateMessageDto {
  text?: string
  attachments?: MessageAttachmentDto[]
  order: number
}

export interface UpdateTemplateMessageDto {
  text?: string
  attachments?: MessageAttachmentDto[]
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
