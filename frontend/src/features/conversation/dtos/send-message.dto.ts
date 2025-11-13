export interface SendMessageDto {
  psid: string
  message?: string
  conversationId: string
  channelId: string
  attachments?: Array<{
    id: number
    attachmentId?: string
    type: "image" | "video" | "audio" | "file"
    url?: string
    name?: string
    mimeType?: string
    size?: number
  }>
}


