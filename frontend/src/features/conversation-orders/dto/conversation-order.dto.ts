/**
 * DTO tạo đơn hàng mới
 */
export interface CreateConversationOrderDto {
  conversationId: string
  psid: string
  customerName: string
  customerId: string
  phone: string
  address: string
  totalAmount: number
  discount?: number
  shippingFee?: number
  notes?: string
  customerNote?: string
}

/**
 * DTO cập nhật đơn hàng
 */
export interface UpdateConversationOrderDto {
  orderStatus?: "pending" | "confirmed" | "processing" | "shipping" | "delivered" | "cancelled" | "returned"
  paymentStatus?: "unpaid" | "partial" | "paid" | "refunded"
  trackingNumber?: string
  notes?: string
  customerNote?: string
  cancelReason?: string
}