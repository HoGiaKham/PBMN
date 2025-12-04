import { httpRequest } from "@/lib/server"
import type {
  CalculateShippingFeeDto,
  CalculateShippingFeeResponse,
  CreateShipmentDto,
} from "../types/order-service.types"

/**
 * Order Shipment Service
 * Các service liên quan đến vận đơn và tính phí vận chuyển
 */

/**
 * Tính phí vận chuyển
 */
export async function calculateShippingFee(
  orderId: string,
  dto: CalculateShippingFeeDto,
): Promise<CalculateShippingFeeResponse> {
  return httpRequest(`/orders/shipments/calculate-fee`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Tạo vận đơn cho đơn hàng
 */
export async function createShipment(dto: CreateShipmentDto) {
  return httpRequest(`/orders/shipments`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật vận đơn
 */
export async function updateShipment(dto: any) {
  return httpRequest(`/orders/shipments`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Lấy danh sách vận đơn theo order ID
 */
export async function getShipmentsByOrderId(orderId: string) {
  return httpRequest(`/orders/shipments/order/${orderId}`, {
    method: "GET",
  })
}

/**
 * Lấy chi tiết vận đơn theo ID
 */
export async function getShipmentById(id: string) {
  return httpRequest(`/orders/shipments/${id}`, {
    method: "GET",
  })
}

/**
 * Hủy vận đơn
 */
export async function cancelShipment(dto: { orderId: string; orderShipmentId: string }) {
  return httpRequest(`/orders/shipments/cancel`, {
    method: "POST",
    body: dto,
  })
}

