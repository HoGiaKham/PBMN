import { OrderEntity } from "../entities/order.entity";

export interface IOrderRepository {
  findAll(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string; // Deprecated: giữ lại để backward compatibility
    customerSearch?: string; // Tìm kiếm theo tên khách hàng hoặc số điện thoại
    orderSearch?: string; // Tìm kiếm theo mã đơn hàng, mã đơn ngoài, hoặc người tạo đơn
    shipmentSearch?: string; // Tìm kiếm theo mã vận đơn
    hasShipment?: boolean; // true: đã vận đơn, false: chưa vận đơn, undefined: tất cả
    shippingProvider?: string; // Filter theo đơn vị vận chuyển
    isPrinted?: boolean; // true: đã in vận đơn, false: chưa in vận đơn, undefined: tất cả
    hasVatInvoice?: boolean; // true: đã xuất hóa đơn, false: chưa xuất hóa đơn, undefined: tất cả
    disableGenerateInvoice?: boolean; // true: cần xuất hóa đơn thủ công, false: tự động tạo hóa đơn, undefined: tất cả
    flowId?: string; // id telesales flow mapping theo table telesales_task của order
    productId?: string; // Filter theo sản phẩm (kiểm tra sản phẩm có trong order items)
    hasTaxCode?: boolean; // true: có mã số thuế, false: không có mã số thuế, undefined: tất cả
    fromDate?: string; // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ
    toDate?: string; // Filter theo ngày tạo (format: YYYY-MM-DD), chỉ lấy ngày, bỏ phần giờ
  }): Promise<{
    data: OrderEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<OrderEntity | null>;

  findByConversationId(conversationId: string): Promise<OrderEntity[]>;

  findByCustomerId(customerId: string): Promise<OrderEntity[]>;

  lookupOrders(params: {
    phone?: string;
    psid?: string;
    conversationId?: string;
  }): Promise<OrderEntity[]>;

  create(data: Partial<OrderEntity>): Promise<OrderEntity>;

  update(id: string, data: Partial<OrderEntity>): Promise<OrderEntity>;

  delete(id: string): Promise<void>;

  getStatistics(params: {
    search?: string; // Deprecated: giữ lại để backward compatibility
    customerSearch?: string;
    orderSearch?: string;
    shipmentSearch?: string;
  }): Promise<Array<{ status: string; count: string }>>;

  getDashboardStats(params: { start: Date; end: Date }): Promise<{
    orderCount: string;
    totalAmount: string;
    productCount: string;
  }>;

  /**
   * Check xem có order COMPLETED nào theo phones hoặc conversationId không (chỉ return boolean, query nhanh)
   * Chỉ check order có status = COMPLETED (đã hoàn tất)
   * @param phones Mảng phones để tìm kiếm (optional)
   * @param conversationId ConversationId để tìm kiếm (optional)
   * @returns true nếu có order completed (theo phones HOẶC conversationId), false nếu không
   */
  hasOrderByPhonesOrConversationId(
    phones?: Array<{ international?: string; national?: string; raw?: string }>,
    conversationId?: string,
  ): Promise<boolean>;

  getProductStatistics(params: {
    status?: string;
    search?: string;
    customerSearch?: string;
    orderSearch?: string;
    shipmentSearch?: string;
    hasShipment?: boolean;
    shippingProvider?: string;
    isPrinted?: boolean;
    hasVatInvoice?: boolean;
    disableGenerateInvoice?: boolean;
    productId?: string;
    hasTaxCode?: boolean;
    fromDate?: string;
    toDate?: string;
    flowId?: string;
  }): Promise<
    Array<{
      productId: string | null;
      title: string;
      subtitle: string | null;
      quantity: string;
    }>
  >;
}
