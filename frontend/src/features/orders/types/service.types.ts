export interface GetAllOrdersParams {
  status?: string
  search?: string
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

