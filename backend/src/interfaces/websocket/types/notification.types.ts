export type NotificationStatus = 'processing' | 'done' | 'failed' | 'sucess' | 'default'

export interface NotificationPayload {
  id?: string
  type: string
  status: NotificationStatus
  message?: string
  meta?: Record<string, any>
}
