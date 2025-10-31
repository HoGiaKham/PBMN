export interface SendFacebookMessageDto {
  psid: string
  message?: string
  conversationId: number
  channelId: number
  attachments?: Array<{
    id: number // Upload file ID
    attachmentId?: string // Facebook attachment ID (nếu có)
    type: "image" | "video" | "audio" | "file" // Loại attachment
    url?: string // URL để preview
    name?: string // Tên file
    mimeType?: string // MIME type
    size?: number // Kích thước bytes
  }> // Facebook attachments - format khớp với backend AttachmentInfo
}
