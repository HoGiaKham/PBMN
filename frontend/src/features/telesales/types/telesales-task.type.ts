import type { Customer } from "@/features/customers"
import type { User } from "@/features/user"
import { OrderStatus, PaymentMethod } from "@/lib/shared/enums/order.enums"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import type { IdentifiableEntity, PaginatedQuery, TimestampedEntity } from "@/lib/shared/types"
import type { PhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import type { TelesalesTaskAction } from "./telesales-task-action.type"
import type { TelesalesTaskStatus } from "./telesales-task-status.type"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import type { Order } from "@/features/orders"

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
  duplicatePhoneSameChannel?: boolean // Task trùng số điện thoại trong cùng 1 page
  duplicatePhoneDifferentChannel?: boolean // Task trùng số điện thoại khác page
  duplicatePhoneSameFlow?: boolean // Task trùng số điện thoại trong cùng 1 flow
  duplicatePhoneDifferentFlow?: boolean // Task trùng số điện thoại khác flow

  // Các field bổ sung có thể có
  pageId?: string | null
  pageName?: string | null
}

export interface TelesalesTask extends IdentifiableEntity, TimestampedEntity {
  phone: string
  phones?: PhoneNumberVariants | null
  customerName?: string | null
  customerId?: string | null
  customer?: Customer | null
  isOldCustomer?: boolean
  assignedUserId: string
  assignedUser?: User | null
  assignedByUserId?: string | null
  assignedByUser?: User | null
  groupUserId?: string | null
  group?: {
    id: string
    name: string
    type: string
  } | null
  flowId?: string | null
  flow?: {
    id: string
    name: string
    sourceCode?: string
  } | null
  adsUserId?: string | null
  adsUser?: User | null
  statusId?: string | null
  status?: TelesalesTaskStatus | null
  previousStatusId?: string | null
  previousStatus?: TelesalesTaskStatus | null
  actionId?: string | null
  action?: TelesalesTaskAction | null
  isPendingInteraction?: boolean
  isComplete?: boolean
  isEditable?: boolean
  sourceType?: TelesalesTaskSourceType | null
  metadata?: TelesalesTaskMessageMetadata | null
  notes?: Array<{
    content: string
    createdAt: string
    createdBy: string
    fullName?: string
    username?: string
  }> | null
  updatedBy?: string | null
  updatedByUser?: User | null
  schedulerMetadata?: ScheduledActionMetadata[] | null
  orderId?: string | null
  order?: TelesalesTaskOrder | null
  orderCreatedAt?: string | null
}

/**
 * Simplified Order type for TelesalesTask - chỉ chứa các field cần thiết cho ModalOrder
 * Tất cả field đều optional để linh hoạt khi backend trả về không đầy đủ
 */
export interface TelesalesTaskOrder {
  id?: string
  orderNumber?: number
  orderStatus?: OrderStatus
  customerId?: string
  customerPhone?: string
  customer?: {
    id?: string
    name?: string
    email?: string
    phones?: Array<{
      formattedNumber?: string
      internationalNumber?: string
      national?: string
      international?: string
    }>
  }
  shippingAddress?: {
    address?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
  items?: Array<{
    id?: string
    productId?: string
    title?: string
    subtitle?: string
    quantity?: number
    price?: number
    total?: number
    isGift?: boolean
  }>
  discount?: number
  shippingFee?: number
  paymentMethod?: PaymentMethod
  codAmount?: number
  paidAmount?: number
  notes?: string
  customerNote?: string
  internalNotes?: Array<{
    content: string
    createdAt: string
    createdBy: string
    fullName?: string
    username?: string
  }> | null
  assignedUserId?: string | null
  isUrgent?: boolean
}

/**
 * Scheduled Action Metadata - Thông tin về các scheduled actions đã được lên lịch
 */
export interface ScheduledActionMetadata {
  actionType: "order_status" | "time"

  /**
   * ID của scheduled action (actionId từ ScheduledAction)
   */
  scheduler: string // actionId

  /**
   * Job ID từ BullMQ để có thể cancel job này sau
   */
  jobId: string

  /**
   * Thời gian sẽ thực hiện (ISO string)
   * Tính từ: current time + delayMs
   */
  time: string

  /**
   * Thời gian delay (milliseconds)
   */
  delayMs: number

  /**
   * ID của activity khi schedule
   */
  activityId: string

  /**
   * ID của action (actionId từ ScheduledAction)
   */
  actionId: string

  /**
   * Trạng thái khi schedule (fromStatusId sau khi chuyển)
   */
  fromStatusId: string

  /**
   * Trạng thái mục tiêu sẽ chuyển đến
   */
  targetStatusId: string
}

export enum TelesalesTaskOrderBy {
  CREATED_AT = "createdAt",
  UPDATED_AT = "updatedAt",
}

export enum TelesalesTaskOrderDirection {
  ASC = "ASC",
  DESC = "DESC",
}

export interface SearchTelesalesTaskDto extends PaginatedQuery {
  phone?: string
  customerName?: string
  statusIds?: string[] // Array of status IDs for filtering multiple statuses
  assignedUserId?: string
  adsUserId?: string
  sourceType?: string
  search?: string // General search
  hasOrder?: boolean // Filter theo có đơn hàng hay không (true: có đơn hàng, false: không có đơn hàng)
  orderStatus?: string // Filter theo trạng thái đơn hàng
  orderBy?: TelesalesTaskOrderBy // Sắp xếp theo: createdAt, updatedAt
  orderDirection?: TelesalesTaskOrderDirection // Hướng sắp xếp: ASC, DESC
  isPendingInteraction?: boolean // Filter theo isPendingInteraction (true: có, false: không, undefined: không check)
  isUnassigned?: boolean // Filter theo tác nghiệp chưa được gán (flowId IS NULL OR groupUserId IS NULL OR assignedUserId IS NULL)
  isUnassignedAdsUser?: boolean // Filter theo tác nghiệp chưa được gán adsUser (adsUserId IS NULL)
  flowId?: string
  groupId?: string
  fromDate?: string
  toDate?: string
  timePreset?: TimePreset
  dateFilterType?: "createdAt" | "orderCreatedAt" // Loại filter: createdAt hoặc orderCreatedAt
}
