import { ConversationOrder } from "../types/conversation-order.type"
import { CreateConversationOrderDto, UpdateConversationOrderDto } from "../dto/conversation-order.dto"
import { httpRequest } from "@/lib/server"

/**
 * Lấy tất cả đơn hàng của một conversation
 */
export async function getConversationOrders(conversationId: string): Promise<ConversationOrder[]> {
  return httpRequest(`/conversation-orders/conversation/${conversationId}`, { method: "GET" })
}

/**
 * Lấy đơn hàng theo ID
 */
export async function getConversationOrderById(orderId: number): Promise<ConversationOrder> {
  return httpRequest(`/conversation-orders/${orderId}`, { method: "GET" })
}

/**
 * Tạo đơn hàng mới
 */
export async function createConversationOrder(dto: CreateConversationOrderDto): Promise<ConversationOrder> {
  return httpRequest("/conversation-orders", { method: "POST", body: dto })
}

/**
 * Cập nhật đơn hàng
 */
export async function updateConversationOrder(
  orderId: number,
  dto: UpdateConversationOrderDto
): Promise<ConversationOrder> {
  return httpRequest(`/conversation-orders/${orderId}`, { method: "PUT", body: dto })
}

/**
 * Xóa đơn hàng
 */
export async function deleteConversationOrder(orderId: number): Promise<void> {
  return httpRequest(`/conversation-orders/${orderId}`, { method: "DELETE" })
}
