export interface GetOrderDashboardParams {
  fromDate?: string
  toDate?: string
}

export interface OrderDashboardData {
  today: {
    orderCount: number
    totalAmount: number
    productCount: number
  }
  yesterday: {
    orderCount: number
    totalAmount: number
    productCount: number
  }
  thisWeek: {
    orderCount: number
    totalAmount: number
    productCount: number
  }
  previousWeek: {
    orderCount: number
    totalAmount: number
    productCount: number
  }
  thisMonth: {
    orderCount: number
    totalAmount: number
    productCount: number
  }
  previousMonth: {
    orderCount: number
    totalAmount: number
    productCount: number
  }
}

export interface OrderDashboardTrendData {
  date: string
  orderCount: number
  totalAmount: number
  productCount: number
}

export interface OrderDashboardResponse {
  summary: OrderDashboardData
  trend: OrderDashboardTrendData[]
}

