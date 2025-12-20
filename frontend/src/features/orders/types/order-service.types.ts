/**
 * Order Service Types & DTOs
 */

/**
 * DTO để tính phí vận chuyển
 */
export interface CalculateShippingFeeDto {
  provider: string
  configId?: string
  fromProvinceId?: string
  fromDistrictId?: string
  fromWardId?: string
  fromDistrictIdGHN?: number
  fromWardCode?: string
  toProvinceId?: string
  toDistrictId?: string
  toWardId?: string
  toDistrictIdGHN?: number
  toWardCode?: string
  weight: number
  length?: number
  width?: number
  height?: number
  items?: Array<{
    name: string
    quantity: number
    weight?: number
    length?: number
    width?: number
    height?: number
  }>
  serviceId?: number
  serviceTypeId?: number | null
  insuranceValue?: number
  codFailedAmount?: number
  coupon?: string | null
}

/**
 * Response từ API tính phí vận chuyển
 */
export interface CalculateShippingFeeResponse {
  fee: number
  totalFee?: number
  serviceFee?: number
  insuranceFee?: number
  codFee?: number
  [key: string]: any
}

/**
 * DTO để tạo vận đơn
 */
export interface CreateShipmentDto {
  orderId: string
  provider: string // 'GHN' | 'GHTK' | 'VTP' | 'INTERNAL' | etc
  configId?: string // Integration config ID (uuid7) - optional cho INTERNAL
  shippingMethod?: string // 'STANDARD' | 'EXPRESS' | etc
  shipmentId?: string
  
  // Items
  items: Array<{
    title: string
    quantity: number
    price: number
    total: number
    weight: number
    length?: number
    width?: number
    height?: number
    sku?: string
  }>

  // Customer info
  customer: {
    name: string
    phone: string
    address: string
    provinceId: string
    districtId: string
    wardId: string
    hamlet?: string
  }

  // Pick info
  pick: {
    name: string
    phone: string
    address: string
    provinceId?: string // ID nội bộ (UUID)
    districtId?: string // ID nội bộ (UUID)
    wardId?: string // ID nội bộ (UUID)
    providerProvinceId?: string // Provider province ID
    providerDistrictId?: string // Provider district ID
    providerWardId?: string // Provider ward ID
  }

  // Optional fields
  codAmount?: number
  codFailedAmount?: number
  isFreeShip?: boolean
  transport?: string
  pickOption?: string
  pickDate?: string
  note?: string

  // Provider metadata (token, shopId, serviceTypeId, etc) - flexible for any provider
  providerMetadata?: Record<string, any>
}

/**
 * Order item để in mã vận đơn
 * Sử dụng type từ shipping provider port
 */
export interface PrintLabelOrderItem {
  shipmentId: string
  orderId: string
  trackingCode: string
  configId: string
  shippingProvider: string
}

/**
 * DTO để in mã vận đơn
 * Nhận mảng orders để có thể in nhiều mã vận đơn cùng lúc
 */
export interface PrintShipmentLabelDto {
  orders: PrintLabelOrderItem[]
}

/**
 * Kết quả in mã vận đơn
 * Sử dụng type từ shipping provider port
 */
export interface PrintLabelResult {
  labelUrl?: string // URL để tải hoặc xem mã vận đơn (PDF, image, etc.) - có thể là relative path
  labelData?: string // Token hoặc data để in mã vận đơn (optional)
  raw?: any // vendor raw response (optional)
  provider?: string // Provider trả về result này (GHN, GHTK, VTP, etc.)
}
