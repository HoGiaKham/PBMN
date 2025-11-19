import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { User } from "@/features/user/types"
import { Customer } from "@/features/customers"
import { TelesalesTaskStatus } from "./telesales-task-status.type"
import { TelesalesTaskAction } from "./telesales-task-action.type"
import { PhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"

/**
 * Metadata interface giống với backend TelesalesTaskMessageMetadata
 */
export interface TelesalesTaskMessageMetadata {
  messageId?: string | null
  conversationId?: string | null
  psid?: string | null
  channelId?: string | null
  providerId?: string | null
  providerName?: string | null
  senderName?: string | null
  text?: string | null
  receivedAt?: string | null
  source?: string | null
  flowId?: string | null // ID của flow assignment đã phân phối task này
  flowName?: string | null // Tên của flow assignment để truy vết
  // Các field bổ sung có thể có
  pageId?: string | null
  pageName?: string | null
  [key: string]: any
}

export interface TelesalesTask extends IdentifiableEntity, TimestampedEntity {
  phone: string
  phones?: PhoneNumberVariants | null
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
  actionId?: string | null
  action?: TelesalesTaskAction | null
  isPendingInteraction?: boolean
  isComplete?: boolean
  sourceType?: TelesalesTaskSourceType | null
  metadata?: TelesalesTaskMessageMetadata | null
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

