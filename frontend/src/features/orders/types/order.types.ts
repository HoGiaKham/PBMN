import type { AddressDistrict, AddressProvince, AddressWard } from "@/features/address"
import { CustomerSource, CustomerStatus, CustomerType } from "@/lib/shared/enums/customer.enums"
import {
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  ShipmentStatus,
  ShippingMethod,
  ShippingProvider,
} from "@/lib/shared/enums/order.enums"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface OrderItem extends IdentifiableEntity, TimestampedEntity {
  orderId: string
  title: string
  subtitle?: string
  quantity: number
  price: number
  discount?: number // Giảm giá trên từng sản phẩm
  total: number
  imageUrl?: string
  sku?: string
  productId?: string
  variantId?: string
  variant?: {
    id: string
    name: string | null
  } | null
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

export interface OrderShipment extends IdentifiableEntity, TimestampedEntity {
  printedAt?: string | null // Ngày in vận đơn
  orderId: string
  trackingNumber: string | null
  needCheck?: boolean
  shippingProvider?: ShippingProvider
  shippingMethod?: ShippingMethod
  status: ShipmentStatus
  codAmount?: number | null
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
    provinceId?: string // ID nội bộ
    districtId?: string // ID nội bộ
    wardId?: string // ID nội bộ
    hamlet?: string
    providerProvinceId?: string // providerAddressId từ address-mapping
    providerDistrictId?: string // providerAddressId từ address-mapping
    providerWardId?: string // providerAddressId từ address-mapping
  }
  pick?: {
    name?: string
    phone?: string
    address?: string
    provinceId?: string // ID nội bộ
    districtId?: string // ID nội bộ
    wardId?: string // ID nội bộ
    providerProvinceId?: string // providerAddressId từ address-mapping
    providerDistrictId?: string // providerAddressId từ address-mapping
    providerWardId?: string // providerAddressId từ address-mapping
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
  items?: OrderShipmentItem[]
}

export interface OrderShipmentItem extends IdentifiableEntity, TimestampedEntity {
  orderShipmentId: string
  title: string
  subtitle?: string
  quantity: number
  price: number
  total: number
  weight?: number
  length?: number
  width?: number
  height?: number
  sku?: string
  productId?: string
  orderItemId?: string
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
  customerTaxCode?: string | null // Mã số thuế của khách hàng
  disableGenerateInvoice?: boolean // Vô hiệu hóa tự động tạo hóa đơn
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
  codAmount?: number // Số tiền COD (Collect On Delivery)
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
  notes?: string
  customerNote?: string
  internalNotes?: Array<{
    content: string
    createdAt: string
    createdBy: string
    fullName?: string
    username?: string
  }> | null
  isUrgent?: boolean
  cancelReason?: string
  confirmedAt?: string
  shippedAt?: string
  deliveredAt?: string
  cancelledAt?: string
  statusUpdatedAt?: string
  vatInvoicedAt?: Date | null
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
  assignedUserId?: string | null
  assignedUser?: {
    id: string
    username: string
    fullName?: string
  } | null
  conversionMetadata?: {
    conversion: boolean
    date: string
  } | null
}

export interface CreateOrderItemDto {
  title: string
  subtitle?: string
  quantity: number
  price: number
  discount?: number // Giảm giá trên từng sản phẩm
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
  customerTaxCode?: string // Mã số thuế của khách hàng
  disableGenerateInvoice?: boolean // Vô hiệu hóa tự động tạo hóa đơn
  providerId?: string // Provider ID (cho customer metadata)
  items: CreateOrderItemDto[]
  discount?: number
  shippingFee?: number
  tax?: number
  paymentStatus?: PaymentStatus
  paymentMethod?: PaymentMethod
  codAmount?: number // Số tiền COD (Collect On Delivery)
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
  // Pick address fields
  pickName?: string
  pickPhone?: string
  pickAddress?: string
  pickProvinceId?: string // ID tỉnh/thành phố (UUID nội bộ)
  pickDistrictId?: string // ID quận/huyện (UUID nội bộ)
  pickWardId?: string // ID phường/xã (UUID nội bộ)
  pickProviderProvinceId?: string // Provider province ID
  pickProviderDistrictId?: string // Provider district ID
  pickProviderWardId?: string // Provider ward ID
  // Provider address IDs (từ address mapping)
  providerProvinceId?: string
  providerDistrictId?: string
  providerWardId?: string
  customerNote?: string
  internalNotes?: Array<{
    content: string
    createdAt: string
    createdBy: string
    fullName?: string
    username?: string
  }>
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

export interface OrderHistoryItem extends IdentifiableEntity, TimestampedEntity {
  orderId: string
  action: string
  oldStatus?: string
  newStatus?: string
  description?: string
  changes?: Record<string, any>
  source?: string
  changedBy?: string
  changer?: {
    id: string
    username?: string
    fullName?: string
  } | null
}

export interface OrderShipmentHistoryItem extends IdentifiableEntity, TimestampedEntity {
  shipmentId: string
  action: string
  oldStatus?: string
  newStatus?: string
  description?: string
  changes?: Record<string, any>
  source?: string
  changedBy?: string
  changedByUser?: {
    id: string
    username?: string
    fullName?: string
  } | null
}

export interface OrderHistoryResponse {
  orderHistory: OrderHistoryItem[]
  shipmentHistory: OrderShipmentHistoryItem[]
}
