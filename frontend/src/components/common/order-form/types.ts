import { PaymentMethod } from "@/lib/shared/enums/order.enums"
import type { Order } from "@/features/orders"

/**
 * Product - Sản phẩm trong hệ thống (chỉ để chọn)
 * Được load từ API, không thể edit trực tiếp
 */
export interface Product {
  id: string
  name: string
  price?: number
  unit?: string
  category?: { name: string }
  /**
   * Khối lượng sản phẩm (gram)
   */
  weight?: number | null
  /**
   * Chiều dài sản phẩm (cm)
   */
  length?: number | null
  /**
   * Chiều rộng sản phẩm (cm)
   */
  width?: number | null
  /**
   * Chiều cao sản phẩm (cm)
   */
  height?: number | null
}

/**
 * OrderItem - Item trong đơn hàng (có thể edit)
 * Được tạo từ Product nhưng có thể chỉnh sửa giá, số lượng, gift status
 */
export interface OrderItem {
  id: string // Client-side ID để quản lý trong form
  productId?: string // ID của Product được chọn (optional vì có thể nhập tay)
  title: string // Tên sản phẩm (có thể edit)
  subtitle: string // Mô tả/category (có thể edit)
  quantity: number // Số lượng
  price: number // Giá (có thể edit, khác với Product.price)
  isGift: boolean // Có phải hàng tặng kèm không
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

/**
 * @deprecated Use OrderItem instead
 * Giữ lại để tương thích ngược
 */
export type OrderFormProductItem = OrderItem

/**
 * Form values cho order form
 */
export interface OrderFormValues {
  // Customer info
  name: string
  phone: string
  email: string
  
  // Address (legacy - text fields)
  address: string
  addressLine?: string // Structured address line (số nhà, tên đường)
  city: string
  state: string
  postalCode: string
  country: string
  
  // Address (structured - dropdowns)
  provinceId: string
  districtId: string
  wardId: string
  
  // Order Items
  items: OrderItem[]
  
  // Payment
  discount: number
  shippingFee: number
  freeShipping: boolean
  paymentMethod: PaymentMethod
  
  // Notes
  notes: string
  customerNote: string
}

/**
 * Initial data để populate form
 */
export interface OrderFormInitialData {
  name?: string
  phone?: string
  email?: string
  address?: string
  addressLine?: string // Structured address line (số nhà, tên đường)
  city?: string
  state?: string
  postalCode?: string
  country?: string
  provinceId?: string
  districtId?: string
  wardId?: string
  items?: OrderItem[]
  discount?: number
  shippingFee?: number
  freeShipping?: boolean
  paymentMethod?: PaymentMethod
  notes?: string
  customerNote?: string
}

/**
 * Options cho useOrderForm hook
 */
export interface UseOrderFormOptions {
  /** Order hiện tại (nếu đang edit) */
  order?: Order | null
  
  /** Initial data để populate form */
  initialData?: OrderFormInitialData
  
  /** Callback khi submit thành công */
  onSuccess?: (order: Order) => void
  
  /** Callback khi submit thất bại */
  onError?: (error: Error) => void
  
  /** Customer ID (nếu đã biết) */
  customerId?: string | null
  
  /** Conversation ID (cho inbox orders) */
  conversationId?: string
  
  /** Source platform ID (PSID) */
  sourcePlatformId?: string
  
  /** Channel ID */
  channelId?: string
  
  /** Task ID (cho telesales orders) */
  taskId?: string
  
  /** Order type */
  orderType?: string
  
  /** Provider ID (cho customer metadata tracking) */
  providerId?: string
  
  /** Có sử dụng structured address (province/district/ward) hay không */
  useStructuredAddress?: boolean
}

/**
 * Validation errors
 */
export interface OrderFormErrors {
  name?: string
  phone?: string
  products?: string
  address?: string
  provinceId?: string
  districtId?: string
  wardId?: string
  general?: string
}

