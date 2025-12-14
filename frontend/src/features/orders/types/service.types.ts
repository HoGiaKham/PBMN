export interface GetAllOrdersParams {
  status?: string
  search?: string
  hasShipment?: boolean // true: đã vận đơn, false: chưa vận đơn, undefined: tất cả
  shippingProvider?: string // Filter theo đơn vị vận chuyển
  page?: number
  limit?: number
}

export interface GetOrderStatisticsParams {
  search?: string
}

export interface OrderStatisticsItem {
  status: string
  count: number
}

export interface OrderStatisticsResponse {
  statistics: OrderStatisticsItem[]
  total: number
}
