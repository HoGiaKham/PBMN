import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { User } from "@/features/user/types"
import { Customer } from "@/features/customers"
import { TelesalesTaskStatus } from "./telesales-task-status.type"

export interface TelesalesTask extends IdentifiableEntity, TimestampedEntity {
  phone: string
  phones?: string[] | null
  customerName?: string | null
  customerId?: string | null
  customer?: Customer | null
  assignedUserId: string
  assignedUser?: User | null
  assignedByUserId?: string | null
  assignedByUser?: User | null
  groupUserId?: string | null
  adsUserId?: string | null
  adsUser?: User | null
  statusId?: string | null
  status?: TelesalesTaskStatus | null
  sourceType?: string | null
  metadata?: Record<string, any> | null
  notes?: Array<{
    content: string
    createdAt: string
    createdBy: string
  }> | null
  updatedBy?: string | null
  updatedByUser?: User | null
}

export interface SearchTelesalesTaskDto {
  page?: number
  limit?: number
  phone?: string
  customerName?: string
  statusId?: string
  assignedUserId?: string
  adsUserId?: string
  sourceType?: string
  search?: string // General search
}

