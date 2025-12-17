export interface WebhookLog {
  id: string
  source: string // 'facebook' | 'tiktok' | 'google' | ...
  event: string | null // Loại event (nếu có), ví dụ: 'adaccount_update'
  payload: Record<string, any> // Payload gốc từ webhook
  metadata?: {
    events?: string[] // Danh sách event types (comment, referral, message, delivery, etc.)
    descriptions?: Array<{
      type: string
      description: string
      error?: boolean
    }>
    isError?: boolean // Có lỗi hay không
    errors?: Array<{
      type: string
      message: string
      stack?: string
    }> // Danh sách lỗi
  } // Metadata từ webhook processing
  createdAt: string // ISO string (FE sẽ nhận dưới dạng string từ JSON)
  updatedAt: string // ISO string (FE sẽ nhận dưới dạng string từ JSON)
}
