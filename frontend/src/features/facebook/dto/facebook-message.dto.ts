import { MessageType } from "@/lib/shared/enums/message.enums"

/**
 * Internal User - Người dùng hệ thống gửi tin nhắn
 */
export interface InternalUser {
  id: number
  username: string
  fullName: string
  email: string
  avatar?: string | null
}

/**
 * Normalized Attachment - File đính kèm được chuẩn hóa
 */
export interface NormalizedAttachment {
  id: string
  type: "image" | "video" | "file" | "audio" | "sticker" | "template"
  size: number | null
  url: string | null
  previewUrl?: string | null
  mimeType?: string | null
  name?: string | null
  templateData?: any // Dữ liệu template (generic_template, button_template, etc) - old format
  payload?: any // Dữ liệu template payload (receipt, generic, etc) - new format
}

/**
 * Container chứa danh sách attachments
 */
export interface NormalizedAttachmentContainer {
  data: NormalizedAttachment[]
}

/**
 * Facebook Message DTO
 */
export interface FacebookMessage {
  id: number
  conversationId: number
  message: string
  senderPsid: string
  senderName?: string
  direction: "inbound" | "outbound"
  sentAt: string
  attachments?: NormalizedAttachmentContainer
  internalUser?: InternalUser | null // Người gửi từ hệ thống (nếu là outbound)
  messageType?: MessageType // Loại tin nhắn (message, receipt, template, etc)
}

