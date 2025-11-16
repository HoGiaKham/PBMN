import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { User } from "@/features/user/types"
import { Customer } from "@/features/customers"
import { TelesalesTaskStatus } from "./telesales-task-status.type"

export interface TelesalesTask extends IdentifiableEntity, TimestampedEntity {
  phone: string
  customerName?: string | null
  customerId?: string | null
  customer?: Customer | null
  userId: string
  user?: User
  groupUserId?: string | null
  adsUserId?: string | null
  adsUser?: User | null
  statusId: string
  status?: TelesalesTaskStatus
  metadata?: Record<string, any> | null
  notes?: Array<{
    content: string
    createdAt: string
    createdBy: string
  }> | null
}

export interface SearchTelesalesTaskDto {
  page?: number
  limit?: number
  phone?: string
  customerName?: string
  statusId?: string
  userId?: string
  adsUserId?: string
  sourceType?: string
  search?: string // General search
}

