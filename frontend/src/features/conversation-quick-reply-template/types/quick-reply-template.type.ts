/**
 * Attachment structure - phù hợp với Facebook Send API
 */
export interface MessageAttachment {
  id: string // Upload file ID
  attachmentId?: string // Facebook attachment ID (sau khi upload)
  type: "image" | "video" | "audio" | "file" // Loại attachment
  url?: string // URL để preview (optional)
  previewImage?: string // URL để preview (optional)
  name?: string // Tên file (optional)
  mimeType?: string // MIME type (optional)
  size?: number // Kích thước bytes (optional)
}

import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface TemplateMessage
  extends Partial<IdentifiableEntity>,
    Partial<TimestampedEntity> {
  text?: string
  attachments?: MessageAttachment[]
  order: number
}

export interface QuickReplyTemplateTopic extends IdentifiableEntity, TimestampedEntity {
  name: string
  color: string
  channelId: string
  createdBy?: string
  creator?: {
    id: string
    username: string
    fullName?: string
  }
}

export interface QuickReplyTemplate extends IdentifiableEntity, TimestampedEntity {
  channelId: string
  topicId?: string
  topic?: QuickReplyTemplateTopic
  isActive: boolean
  order: number
  createdBy?: string
  updatedBy?: string
  creator?: {
    id: string
    username: string
    fullName: string
  }
  updater?: {
    id: string
    username: string
    fullName: string
  }
  messages: TemplateMessage[]
}
