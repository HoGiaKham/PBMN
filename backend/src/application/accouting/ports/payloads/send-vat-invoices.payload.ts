import { AccountingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";

/**
 * Payload để cập nhật vận đơn (Generic với provider metadata)
 * Giống với CreateShipmentPayload nhưng có thêm trackingCode/orderCode để identify shipment
 */
export interface SendVatInvoicesPayload {
  config: AccountingConfigData;
  templateId: string;
  templateType: string;
  templateCode: string;
  orders: SendVatInvoice[];
}


/**
 * Dữ liệu hóa đơn VAT chuẩn hóa (Canonical Model)
 * Map từ OrderEntity → type này → Provider specific payload
 */
export interface SendVatInvoice {
  orderId: string; // Id đơn hàng
  totalAmount: number; // Tổng tiền (đã trừ phần giảm giá)
  discountAmount: number; // Tiền giảm giá
  customerName?: string; // Tên khách hàng
  customerPhone?: string; // Số điện thoại khách hàng
  paymentMethod: string; // Phương thức thanh toán
  trackingNumber?: string; // Mã vận đơn
  items: {
    orderId: string, // Id đơn hàng
    id: string, // Id hàng hóa
    type: number, // Loại hàng hóa // 1: Product, 2: Promotion, 3: Description, 4: Discount
    code: string, // Mã hàng hóa
    name: string,// Tên hàng hóa
    unit: string, // Đơn vị tính
    quantity: number; // Số lượng
    discount: number; // Tiền giảm giá
    price: number; // Đơn giá
    totalAmount: number // Thành tiền nguyên tệ
    taxPercent: number; // Tỉ lệ thuế
    sortOrder: number; // Số thứ tự 
    sortOrderView: number; // Số thứ tự xem
  }[];
}
