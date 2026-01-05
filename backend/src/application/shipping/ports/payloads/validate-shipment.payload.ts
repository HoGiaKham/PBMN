
/**
 * Payload để cập nhật vận đơn (Generic với provider metadata)
 * Giống với CreateShipmentPayload nhưng có thêm trackingCode/orderCode để identify shipment
 */
export interface ValidateShipmentPayload {
  username: string;
  password: string;
}
