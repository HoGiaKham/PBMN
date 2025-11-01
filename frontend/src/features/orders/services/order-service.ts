import { httpRequest } from "@/lib/server"
import type { Order, CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import { PaginatedResult } from "@/lib/shared/types"

/**
 * Lấy tất cả đơn hàng
 */
export async function getAllOrders(): Promise<PaginatedResult<Order>> {
  return httpRequest("/orders", { method: "GET" })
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
 * Xóa đơn hàng
 */
export async function deleteOrder(id: string): Promise<void> {
  return httpRequest(`/orders/${id}`, { method: "DELETE" })
}
