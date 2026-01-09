
/**
 * Payload để cập nhật vận đơn (Generic với provider metadata)
 * Giống với CreateShipmentPayload nhưng có thêm trackingCode/orderCode để identify shipment
 */
export interface ValidatePayload {
  username: string;
  password: string;
  taxCode?: string;
}
