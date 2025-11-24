import { httpRequest, buildQueryParams } from "@/lib/server"
import type { Order, CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import type { OrderStatus } from "@/features/orders"
import { PaginatedResult } from "@/lib/shared/types"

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

/**
 * Lấy tất cả đơn hàng
 */
export async function getAllOrders(params?: GetAllOrdersParams): Promise<PaginatedResult<Order>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/orders", { method: "GET", query })
}

/**
 * Lấy đơn hàng theo ID
 */
export async function getOrderById(id: string): Promise<Order> {
  return httpRequest(`/orders/${id}`, { method: "GET" })
}

/**
 * Lấy tất cả đơn hàng của một conversation
 */
export async function getOrdersByConversationId(conversationId: string): Promise<Order[]> {
  return httpRequest(`/orders/conversation/${conversationId}`, { method: "GET" })
}

/**
 * Lấy đơn hàng theo customer ID
 */
export async function getOrdersByCustomerId(customerId: string): Promise<Order[]> {
  return httpRequest(`/orders/customer/${customerId}`, { method: "GET" })
}

/**
 * Tra cứu đơn hàng theo phone, psid, hoặc conversationId
 */
export async function lookupOrders(params: {
  phone?: string
  psid?: string
  conversationId?: string
}): Promise<Order[]> {
  const query = buildQueryParams(params)
  return httpRequest("/orders/lookup", { method: "GET", query })
}

/**
 * Tạo đơn hàng mới
 */
export async function createOrder(dto: CreateOrderDto): Promise<Order> {
  return httpRequest("/orders", { method: "POST", body: dto })
}

/**
 * Cập nhật đơn hàng
 */
export async function updateOrder(id: string, dto: UpdateOrderDto): Promise<Order> {
  return httpRequest(`/orders/${id}`, { method: "PUT", body: dto })
}

/**
 * Cập nhật trạng thái đơn hàng
 */
export async function updateOrderStatus(id: string, orderStatus: OrderStatus): Promise<Order> {
  return httpRequest(`/orders/${id}/status`, { method: "PUT", body: { orderStatus } })
}

/**
 * Xóa đơn hàng
 */
export async function deleteOrder(id: string): Promise<void> {
  return httpRequest(`/orders/${id}`, { method: "DELETE" })
}

/**
 * Lấy thống kê đơn hàng theo status
 */
export async function getOrderStatistics(
  params?: GetOrderStatisticsParams,
): Promise<OrderStatisticsResponse> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/orders/statistics", { method: "GET", query })
}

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

/**
 * Lấy dữ liệu dashboard đơn hàng
 */
export async function getOrderDashboard(
  params?: GetOrderDashboardParams,
): Promise<OrderDashboardResponse> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/orders/dashboard", { method: "GET", query })
}
