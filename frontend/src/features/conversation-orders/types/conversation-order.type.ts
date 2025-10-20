/**
 * Conversation Order type
 * Quản lý đơn hàng từ conversations
 */
export interface ConversationOrder {
  id: number
  conversationId: string
  psid: string

  // Thông tin khách hàng
  customerName: string
  customerId: string
  phone: string
  address: string

  // Thông tin đơn hàng
  orderStatus: "pending" | "confirmed" | "processing" | "shipping" | "delivered" | "cancelled" | "returned"
  orderSource: "facebook" | "zalo" | "website" | "phone" | "other"
  sourceId?: string

  // Thông tin thanh toán
  totalAmount: number
  discount: number
  shippingFee: number
  paidAmount: number
  paymentStatus: "unpaid" | "partial" | "paid" | "refunded"
  paymentMethod: "cod" | "bank_transfer" | "momo" | "zalopay" | "credit_card" | "other"

  // Thông tin giao hàng
  shippingMethod: "standard" | "express" | "same_day" | "self_pickup"
  estimatedDeliveryDate?: string
  actualDeliveryDate?: string
  trackingNumber?: string
  shippingProvider?: string

  // Thông tin bổ sung
  notes?: string
  customerNote?: string
  cancelReason?: string

  // Timestamps
  confirmedAt?: string
  shippedAt?: string
  completedAt?: string
  cancelledAt?: string

  // Người tạo/cập nhật
  createdBy: number
  creator?: {
    id: number
    username: string
    fullName?: string
  }
  updatedBy?: number
  updater?: {
    id: number
    username: string
    fullName?: string
  }
  createdAt: string
  updatedAt: string
}

