import {
  OrderType,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  ShippingMethod,
  ShippingProvider,
  ShipmentStatus,
} from "@/lib/shared/enums/order.enums"
import { CustomerSource, CustomerType, CustomerStatus } from "@/lib/shared/enums/customer.enums"
import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type {
  AddressProvince,
  AddressDistrict,
  AddressWard,
} from "@/features/address/services/address.service"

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
  /**
   * Khối lượng sản phẩm (gram)
   */
  weight?: number
  /**
   * Chiều dài sản phẩm (cm)
   */
  length?: number
  /**
   * Chiều rộng sản phẩm (cm)
   */
  width?: number
  /**
   * Chiều cao sản phẩm (cm)
   */
  height?: number
}

export interface ShippingAddress {
  address?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
}

export interface OrderStatusTimeline {
  confirmedAt?: string
  shippedAt?: string
  deliveredAt?: string
  cancelledAt?: string
  statusUpdatedAt?: string
}

export interface OrderShipment extends IdentifiableEntity, TimestampedEntity {
  orderId: string
  trackingNumber: string
  shippingProvider?: ShippingProvider
  shippingMethod?: ShippingMethod
  status: ShipmentStatus
  createdBy?: string | null
  creator?: {
    id: string
    username?: string
    fullName?: string
  } | null
  customer?: {
    name?: string
    phone?: string
    address?: string
    provinceId?: string // providerAddressId từ address-mapping
    districtId?: string // providerAddressId từ address-mapping
    wardId?: string // providerAddressId từ address-mapping
    hamlet?: string
  }
  pick?: {
    name?: string
    address?: string
    province?: string // providerAddressId từ address-mapping
    district?: string // providerAddressId từ address-mapping
    ward?: string // providerAddressId từ address-mapping
    phone?: string
  }
  notes?: string
  cancelReason?: string
  statusTimeline?: {
    confirmedAt?: string
    shippedAt?: string
    deliveredAt?: string
    cancelledAt?: string
    statusUpdatedAt?: string
  }
  metadata?: {
    configId?: string
    configName?: string
    shopId?: string
    serviceTypeId?: number
  }
}

export interface Phone {
  national: string // Số điện thoại quốc tế (ví dụ: "+84")
  international: string // Số điện thoại đã format (ví dụ: "098888...") 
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
    address?: string
    provinceId?: string
    districtId?: string
    wardId?: string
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
  customerId: string | null
  customer?: Customer | null
  customerPhone?: string // Số điện thoại tại thời điểm tạo đơn
  orderStatus: OrderStatus
  items: OrderItem[]
  subtotal: number
  discount: number
  shippingFee: number
  tax: number
  totalAmount: number
  paymentStatus?: PaymentStatus
  paymentMethod?: PaymentMethod
  paidAmount?: number
  paidAt?: string
  shippingAddress?: ShippingAddress // legacy support; prefer structured fields below
  shippingAddressLine?: string
  shippingProvinceId?: string
  shippingDistrictId?: string
  shippingWardId?: string
  shippingCountry?: string
  shippingProvince?: AddressProvince
  shippingDistrict?: AddressDistrict
  shippingWard?: AddressWard
  totalWeight?: number
  shippingMethod?: ShippingMethod
  shippingProvider?: ShippingProvider
  trackingNumber?: string
  currentShipmentId?: string | null
  currentShipment?: OrderShipment | null
  lastShipmentId?: string | null
  lastShipment?: OrderShipment | null
  statusTimeline?: OrderStatusTimeline
  notes?: string
  customerNote?: string
  cancelReason?: string
  confirmedAt?: string
  shippedAt?: string
  deliveredAt?: string
  cancelledAt?: string
  statusUpdatedAt?: string
  isEditable?: boolean // Có thể chỉnh sửa đơn hàng tiếp không
  createdBy?: string | null
  creator?: {
    id: string
    username: string
    fullName?: string
  } | null
  updatedBy?: string | null
  updater?: {
    id: string
    username: string
    fullName?: string
  } | null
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
  /**
   * Khối lượng sản phẩm (gram)
   */
  weight?: number
  /**
   * Chiều dài sản phẩm (cm)
   */
  length?: number
  /**
   * Chiều rộng sản phẩm (cm)
   */
  width?: number
  /**
   * Chiều cao sản phẩm (cm)
   */
  height?: number
}

export interface CreateOrderShipmentItemDto {
  title: string
  quantity: number
  price: number
  weight?: number
  length?: number
  width?: number
  height?: number
  sku?: string
  productId?: string
  orderItemId?: string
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
  providerId?: string // Provider ID (cho customer metadata)
  items: CreateOrderItemDto[]
  discount?: number
  shippingFee?: number
  tax?: number
  freeShipping?: boolean
  paymentStatus?: PaymentStatus
  paymentMethod?: PaymentMethod
  shippingAddress?: ShippingAddress // legacy support; prefer structured fields below
  shippingAddressLine?: string
  shippingProvinceId?: string
  shippingDistrictId?: string
  shippingWardId?: string
  shippingCountry?: string
  shippingMethod?: ShippingMethod
  shippingProvider?: ShippingProvider
  // Order shipment fields (optional - chỉ tạo nếu có các field này)
  configId?: string
  shopId?: string
  serviceTypeId?: number
  shipmentItems?: CreateOrderShipmentItemDto[]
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
