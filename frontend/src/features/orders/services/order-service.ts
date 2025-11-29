import { httpRequest, buildQueryParams } from "@/lib/server"
import type { Order, CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import type { OrderStatus } from "@/features/orders"
import { PaginatedResult } from "@/lib/shared/types"
import type {
  GetAllOrdersParams,
  GetOrderStatisticsParams,
  OrderStatisticsResponse,
} from "../types/service.types"
import type {
  GetOrderDashboardParams,
  OrderDashboardResponse,
} from "../types/dashboard.types"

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


/**
 * Lấy dữ liệu dashboard đơn hàng
 */
export async function getOrderDashboard(
  params?: GetOrderDashboardParams,
): Promise<OrderDashboardResponse> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/orders/dashboard", { method: "GET", query })
}

/**
 * Tính phí vận chuyển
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

export interface CalculateShippingFeeResponse {
  fee: number
  totalFee?: number
  serviceFee?: number
  insuranceFee?: number
  codFee?: number
  [key: string]: any
}

export async function calculateShippingFee(
  orderId: string,
  dto: CalculateShippingFeeDto,
): Promise<CalculateShippingFeeResponse> {
  return httpRequest(`/orders/${orderId}/shipments/calculate-fee`, {
    method: "POST",
    body: dto,
  })
}