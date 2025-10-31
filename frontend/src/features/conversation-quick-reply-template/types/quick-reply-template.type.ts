/**
 * Attachment structure - phù hợp với Facebook Send API
 */
export interface MessageAttachment {
  id: number // ID Upload file
  attachmentId?: string // Facebook attachment ID (sau khi upload)
  type: "image" | "video" | "audio" | "file" // Loại attachment
  url?: string // URL để preview (optional)
  previewImage?: string // URL để preview (optional)
  name?: string // Tên file (optional)
  mimeType?: string // MIME type (optional)
  size?: number // Kích thước bytes (optional)
}

export interface TemplateMessage {
  id?: string
  text?: string
  attachments?: MessageAttachment[] // Mảng attachments phù hợp với API sendToFacebook
  order: number
  createdAt?: Date
  updatedAt?: Date
}

export interface QuickReplyTemplateTopic {
  id: string
  name: string
  color: string
  channelId: number
  createdBy?: number
  creator?: {
    id: number
    username: string
    fullName?: string
  }
  createdAt: string
  updatedAt: string
}

export interface QuickReplyTemplate {
  id: string
  channelId: number
  topicId?: string
  topic?: QuickReplyTemplateTopic
  isActive: boolean
  order: number
  createdBy?: number
  updatedBy?: number
  creator?: {
    id: number
    username: string
    fullName: string
  }
  updater?: {
    id: number
    username: string
    fullName: string
  }
  messages: TemplateMessage[]
  createdAt: Date
  updatedAt: Date
}
