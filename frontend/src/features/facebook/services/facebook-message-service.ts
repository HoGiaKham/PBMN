import { httpRequest } from '@/lib/server'
import { FacebookMessage } from '../types'
import { SendFacebookMessageDto } from '../dto'

/**
 * Đồng bộ tin nhắn trong 1 cuộc hội thoại
 */
export async function syncFacebookMessages(conversationId: number): Promise<boolean> {
  return await httpRequest(`/facebook/messages/sync/${conversationId}`, {
    method: 'POST',
  })
}

/**
 * Đồng bộ tin nhắn trong 1 cuộc hội thoại
 */
export async function getFacebookMessages(conversationId: number): Promise<FacebookMessage[]> {
  return await httpRequest(`/facebook/messages/conversation/${conversationId}`, { method: 'GET' })
}

/**
 * Gửi tin nhắn Facebook
 */
export async function sendFacebookMessage(payload: SendFacebookMessageDto): Promise<boolean> {
  return await httpRequest('/facebook/messages/send', {
    method: 'POST',
    body: payload,
  })
}
