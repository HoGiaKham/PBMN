export interface SendMessageDto {
  provider: string // Provider name (e.g., "facebook")
  psid: string
  message?: string
  // conversationId: string
  channelId: string
  replyId?: string // Internal message ID (uuid)
  replyMessageId?: string // Message ID (mid)
  commentId?: string // Comment ID (provider comment id)
  attachments?: Array<{
    id: string
    attachmentId?: string
    type: "image" | "video" | "audio" | "file"
    url?: string
    name?: string
    mimeType?: string
    size?: number
  }>
}
