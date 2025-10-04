export interface WebhookLog {
  id: number
  source: string // 'facebook' | 'tiktok' | 'google' | ...
  event: string | null // Loại event (nếu có), ví dụ: 'adaccount_update'
  payload: Record<string, any> // Payload gốc từ webhook
  createdAt: string // ISO string (FE sẽ nhận dưới dạng string từ JSON)
}
