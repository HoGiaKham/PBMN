export interface AttachmentDto {
  type: "image" | "video" | "file" | "audio"
  url: string
}

export interface SendFacebookMessageDto {
  psid: string
  message?: string
  conversationId: number
  channelId: number
  attachments?: AttachmentDto[]
}
