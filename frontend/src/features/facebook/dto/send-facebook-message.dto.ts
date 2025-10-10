export interface SendFacebookMessageDto {
  psid: string
  message?: string
  conversationId: number
  channelId: number
  attachments?: Array<{ 
    id: string
    type: "image" | "video" | "audio" | "file" | "template"
  }> // Facebook attachments with ID and type
}
