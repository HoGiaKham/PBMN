import { httpRequest, buildQueryParams } from "@/lib/server"
import type { Order, CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import type { OrderStatus } from "@/features/orders"
import { PaginatedResult } from "@/lib/shared/types"

export interface GetAllOrdersParams {
  status?: string
  customerName?: string
  creatorName?: string
  page?: number
  limit?: number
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
