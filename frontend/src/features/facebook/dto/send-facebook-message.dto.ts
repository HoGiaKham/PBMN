export interface SendFacebookMessageDto {
  psid: string
  message?: string
  conversationId: number
  channelId: number
  attachmentIds?: string[] // Facebook attachment IDs
}
