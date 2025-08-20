export interface FacebookMessage {
  id: number
  conversationId: number
  message: string
  senderPsid: string
  senderName?: string
  direction: 'inbound' | 'outbound'
  sentAt: string
}
