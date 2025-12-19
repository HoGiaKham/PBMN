import { httpRequest } from "@/lib/server"
import type {
  CalculateShippingFeeDto,
  CalculateShippingFeeResponse,
  CreateShipmentDto,
  PrintShipmentLabelDto,
  PrintLabelResult,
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
  return httpRequest(`/orders/shipments/create`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật vận đơn
 */
export async function updateShipment(dto: any) {
  return httpRequest(`/orders/shipments/update`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Tạo hoặc cập nhật vận đơn (chỉ lưu, không gửi provider)
 * Nếu dto có shipmentId thì update, không có thì create
 */
export async function createOrUpdateShipment(
  dto: CreateShipmentDto & {
    shipmentId?: string
  },
) {
  return httpRequest(`/orders/shipments`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Gửi vận đơn sang provider (chỉ cần orderId)
 */
export async function sendShipmentToProvider(orderId: string) {
  return httpRequest(`/orders/shipments/send`, {
    method: "POST",
    body: { orderId },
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

/**
 * In mã vận đơn
 * Trả về mảng PrintLabelResult (mỗi provider một result)
 */
export async function printShipmentLabel(dto: PrintShipmentLabelDto): Promise<PrintLabelResult[]> {
  return httpRequest<PrintLabelResult[]>(`/orders/shipments/print-label`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật trạng thái vận đơn
 */
export async function updateShipmentStatus(
  shipmentId: string,
  status: string,
): Promise<any> {
  return httpRequest(`/orders/shipments/${shipmentId}/status`, {
    method: "POST",
    body: { status },
  })
}