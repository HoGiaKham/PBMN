export interface TelesalesTaskLog {
  id: string
  taskId: string
  activityType: string
  fromStatusId?: string | null
  toStatusId?: string | null
  userId?: string | null
  description?: string | null
  isScheduler: boolean
  metadata?: Record<string, any> | null
  createdAt: string
  updatedAt: string
  // Relations
  user?: {
    id: string
    fullName?: string | null
    username?: string | null
  } | null
  fromStatus?: {
    id: string
    label: string
    code?: string | null
  } | null
  toStatus?: {
    id: string
    label: string
    code?: string | null
  } | null
  task?: {
    id: string
    customerName?: string | null
    phone?: string | null
  } | null
}
