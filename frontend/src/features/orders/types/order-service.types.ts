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
  provider: string // 'GHN' | 'GHTK' | 'VTP' | etc
  configId: string // Integration config ID (uuid7)
  shippingMethod?: string // 'STANDARD' | 'EXPRESS' | etc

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
    address: string
    province: string // GHN: provider ID, GHTK: name
    district: string // GHN: provider ID, GHTK: name
    ward: string // GHN: provider ID, GHTK: name
    phone: string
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

