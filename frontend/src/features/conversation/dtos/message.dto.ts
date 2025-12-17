import { MessageType } from "@/lib/shared/enums/message.enum"

export interface InternalUser {
  id: string
  username: string
  fullName: string
}

export interface NormalizedAttachment {
  id: string
  type: "image" | "video" | "file" | "audio" | "sticker" | "template"
  size: number | null
  url: string | null
  previewUrl?: string | null
  mimeType?: string | null
  name?: string | null
  templateData?: any
  payload?: any
}

export interface NormalizedAttachmentContainer {
  data: NormalizedAttachment[]
}

export interface FacebookMessage {
  id: string
  messageId?: string
  conversationId: string
  message: string
  senderPsid: string
  senderName?: string
  direction: "inbound" | "outbound"
  sentAt: string
  attachments?: NormalizedAttachmentContainer
  internalUser?: InternalUser | null
  messageType?: MessageType
  replyTo?: {
    id: string
    messageId: string
    snippet: string
  }
  canReply?: boolean
  isDeleted?: boolean
  deletedByUser?: InternalUser | null
}
