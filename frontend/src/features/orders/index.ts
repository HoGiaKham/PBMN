export * from "./types/order.types"
export * from "./types/service.types"
export * from "./types/dashboard.types"
export * from "./types/order-service.types"
export {
  getAllOrders,
  getOrderById,
  getOrdersByConversationId,
  getOrdersByCustomerId,
  createOrder,
  updateOrder,
  createOrUpdateOrder,
  updateOrderStatus,
  deleteOrder,
  getOrderStatistics,
  getOrderDashboard,
  getOrderHistory,
} from "./services/order.service"

export {
  createShipment,
  updateShipment,
  createOrUpdateShipment,
  sendShipmentToProvider,
  cancelShipment,
  printShipmentLabel,
  calculateShippingFee,
  getShipmentsByOrderId,
  getShipmentById,
  updateShipmentStatus,
} from "./services/order-shipment.service"
export {
  OrderType,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  ShippingMethod,
  ShippingProvider,
  PAYMENT_STATUS_CONFIG,
} from "@/lib/shared/enums/order.enums"
export { ORDER_STATUS_CONFIG } from "@/lib/shared/enums/order-status-config"
export {
  CustomerSource,
  CustomerType,
  CustomerStatus,
  CUSTOMER_SOURCE_CONFIG,
  CUSTOMER_TYPE_CONFIG,
  CUSTOMER_STATUS_CONFIG,
} from "@/lib/shared/enums/customer.enums"
export { formatCreateOrderDto, formatUpdateOrderDto } from "./utils/format-order-dto"

// Export queries
export * from "./queries"
