import {
  OrderType,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  ShippingMethod,
  ShippingProvider,
} from "@/lib/shared/enums/order.enums"
import { CustomerSource, CustomerType, CustomerStatus } from "@/lib/shared/enums/customer.enums"
import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface OrderItem extends IdentifiableEntity, TimestampedEntity {
  orderId: string
  title: string
  subtitle?: string
  quantity: number
  price: number
  total: number
  imageUrl?: string
  sku?: string
  productId?: string
  isGift?: boolean // Hàng tặng kèm - không tính vào tổng đơn hàng
}

export interface ShippingAddress {
  address?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
}

export interface Phone {
  internationalNumber: string // Số điện thoại quốc tế (ví dụ: "+84")
  formattedNumber: string // Số điện thoại đã format (ví dụ: "098888...")
}

export interface Customer extends IdentifiableEntity, TimestampedEntity {
  name: string
  source: CustomerSource
  type: CustomerType
  status: CustomerStatus
  psid?: string
  email?: string
  phones?: Phone[]
  addresses?: Array<{
    street1?: string
    street2?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
    isDefault?: boolean
  }>
  notes?: string
}

export interface Order extends IdentifiableEntity, TimestampedEntity {
  orderNumber: number
  orderType: OrderType
  conversationId?: string
  sourcePlatformId?: string
  externalOrderId?: string
  channelId?: string
  customerId: string
  customer?: Customer
  customerPhone?: string // Số điện thoại tại thời điểm tạo đơn
  orderStatus: OrderStatus
  items: OrderItem[]
  subtotal: number
  discount: number
  shippingFee: number
  tax: number
  totalAmount: number
  paymentStatus: PaymentStatus
  paymentMethod: PaymentMethod
  paidAmount: number
  paidAt?: string
  shippingAddress?: ShippingAddress
  shippingMethod: ShippingMethod
  shippingProvider?: ShippingProvider
  trackingNumber?: string
  estimatedDeliveryDate?: string
  actualDeliveryDate?: string
  notes?: string
  customerNote?: string
  cancelReason?: string
  confirmedAt?: string
  shippedAt?: string
  deliveredAt?: string
  cancelledAt?: string
  statusUpdatedAt?: string
  createdBy?: string
  creator?: {
    id: string
    username: string
    fullName?: string
  }
  updatedBy?: string
  updater?: {
    id: string
    username: string
    fullName?: string
  }
}

export interface CreateOrderItemDto {
  title: string
  subtitle?: string
  quantity: number
  price: number
  imageUrl?: string
  sku?: string
  productId?: string
  isGift?: boolean // Hàng tặng kèm - không tính vào tổng đơn hàng
}

export interface CreateOrderDto {
  orderType?: OrderType
  conversationId?: string
  sourcePlatformId?: string
  channelId?: string
  taskId?: string // Telesales task ID - nếu order được tạo từ task
  customerId?: string
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  items: CreateOrderItemDto[]
  discount?: number
  shippingFee?: number
  tax?: number
  freeShipping?: boolean
  paymentStatus?: PaymentStatus
  paymentMethod?: PaymentMethod
  shippingAddress?: ShippingAddress
  shippingMethod?: ShippingMethod
  shippingProvider?: ShippingProvider
  notes?: string
  customerNote?: string
}

export interface UpdateOrderDto extends Partial<CreateOrderDto> {
  orderStatus?: OrderStatus
  trackingNumber?: string
  cancelReason?: string
}

export const PaymentMethodOptions = [
  { label: "COD - Thanh toán khi nhận hàng", value: PaymentMethod.COD },
  { label: "Chuyển khoản", value: PaymentMethod.BANK_TRANSFER },
  { label: "Ví MoMo", value: PaymentMethod.MOMO },
  { label: "Ví ZaloPay", value: PaymentMethod.ZALOPAY },
  { label: "VNPay", value: PaymentMethod.VNPAY },
]

export const PaymentMethodMap: Record<PaymentMethod, { label: string; value: PaymentMethod }> = {
  [PaymentMethod.COD]: { label: "COD - Thanh toán khi nhận hàng", value: PaymentMethod.COD },
  [PaymentMethod.BANK_TRANSFER]: { label: "Chuyển khoản", value: PaymentMethod.BANK_TRANSFER },
  [PaymentMethod.MOMO]: { label: "Ví MoMo", value: PaymentMethod.MOMO },
  [PaymentMethod.ZALOPAY]: { label: "Ví ZaloPay", value: PaymentMethod.ZALOPAY },
  [PaymentMethod.VNPAY]: { label: "VNPay", value: PaymentMethod.VNPAY },
  [PaymentMethod.CREDIT_CARD]: { label: "Thẻ tín dụng", value: PaymentMethod.CREDIT_CARD },
  [PaymentMethod.OTHER]: { label: "Khác", value: PaymentMethod.OTHER },
} as const
