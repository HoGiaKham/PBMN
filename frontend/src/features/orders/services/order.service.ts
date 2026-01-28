import { httpRequest, buildQueryParams } from "@/lib/server"
import type { Order, CreateOrderDto, UpdateOrderDto } from "../types/order.types"
import type { OrderStatus } from "@/features/orders"
import type { PaginatedResult } from "@/lib/shared/types"
import type {
  GetAllOrdersParams,
  GetOrderStatisticsParams,
  OrderStatisticsResponse,
  OrderProductStatisticItem,
} from "../types/service.types"
import type { GetOrderDashboardParams, OrderDashboardResponse } from "../types/dashboard.types"

/**
 * Order Service
 * Các service liên quan đến quản lý đơn hàng
 */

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
 * Tạo hoặc cập nhật đơn hàng
 * Nếu dto có orderId thì update, không có thì create
 */
export async function createOrUpdateOrder(
  dto: CreateOrderDto & { orderId?: string },
): Promise<Order> {
  return httpRequest("/orders", { method: "POST", body: dto })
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
 * Lấy thống kê sản phẩm theo bộ lọc đơn hàng
 */
export async function getOrderProductStatistics(
  params?: GetAllOrdersParams,
): Promise<OrderProductStatisticItem[]> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/orders/product-statistics", { method: "GET", query })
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
 * Lấy lịch sử đơn hàng và vận đơn
 */
export async function getOrderHistory(
  orderId: string,
): Promise<import("../types/order.types").OrderHistoryResponse> {
  return httpRequest(`/orders/${orderId}/history`, { method: "GET" })
}

/**
 * Tạo ghi chú nội bộ cho đơn hàng
 */
export async function createInternalNote(orderId: string, content: string): Promise<Order> {
  return httpRequest(`/orders/${orderId}/internal-notes`, {
    method: "POST",
    body: { content },
  })
}

/**
 * Cập nhật thông tin vận chuyển cho đơn hàng
 */
export async function updateOrderShipping(
  orderId: string,
  dto: {
    shippingProvider: string
    trackingNumber: string
    configId?: string
    orderStatus?: string
  },
): Promise<Order> {
  return httpRequest(`/orders/${orderId}/shipping`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Cập nhật order item (quantity, price, discount)
 */
export async function updateOrderItem(
  itemId: string,
  dto: {
    quantity: number
    price: number
    discount?: number
  },
): Promise<import("../types/order.types").OrderItem> {
  return httpRequest(`/orders/items/${itemId}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Cập nhật tổng tiền đơn hàng
 */
export async function updateOrderPayment(
  orderId: string,
  totalAmount: number,
): Promise<Order> {
  return httpRequest(`/orders/${orderId}/payment`, {
    method: "PUT",
    body: { totalAmount },
  })
}

/**
 * Xử lý conversion order (gửi conversion event lên Facebook)
 */
export async function processOrderConversion(orderId: string): Promise<{
  ok: boolean
  description?: string
  result?: any
  metadata?: any
  error?: string
}> {
  return httpRequest(`/orders/${orderId}/process-conversion`, {
    method: "POST",
  })
}
