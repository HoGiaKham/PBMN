import { FacebookResponse } from "./facebook-response.type"

export interface FacebookMessage {
  id: number
  conversationId: number
  message: string
  senderPsid: string
  senderName?: string
  direction: "inbound" | "outbound"
  sentAt: string
  attachments?: FacebookResponse<FacebookAttachmentRaw>
}

export interface FacebookAttachmentRaw {
  id: string
  mime_type?: string
  name?: string
  size?: number

  image_data?: {
    url: string
    preview_url?: string
    width?: number
    height?: number
    render_as_sticker?: boolean
  }

  video_data?: {
    url: string
    width?: number
    height?: number
    length?: number
    rotation?: number
    preview_url?: string
  }

  file_url?: string
  sticker_data?: {
    url?: string
  }
}
