export interface SendFacebookMessageDto {
  psid: string
  message?: string
  conversationId: number
  channelId: number
  attachments?: Array<{ id: string; type: string }> // Facebook attachments with ID and type
}
