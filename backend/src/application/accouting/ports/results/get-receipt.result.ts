/**
 * Kết quả lấy thông tin hóa đơn VAT
 */
export interface GetReceiptResult {
  success: boolean;
  message?: string;
  errorCode?: string;
  
  /**
   * Thông tin hóa đơn
   */
  invoice?: {
    /**
     * ID của hóa đơn (RefID)
     */
    invoiceId: string;

    /**
     * Số hóa đơn
     */
    invoiceNumber: string;

    /**
     * Ký hiệu hóa đơn
     */
    invoiceSeries?: string;

    /**
     * Ngày phát hành
     */
    issueDate?: Date;

    /**
     * Mã tra cứu
     */
    lookupCode?: string;

    /**
     * Trạng thái hóa đơn
     */
    status?: string;

    /**
     * Tổng tiền hàng
     */
    totalSaleAmount?: number;

    /**
     * Tổng tiền VAT
     */
    totalVATAmount?: number;

    /**
     * Tổng tiền thanh toán
     */
    totalAmount?: number;

    /**
     * Thông tin khách hàng
     */
    customer?: {
      name?: string;
      taxCode?: string;
      address?: string;
      email?: string;
      phone?: string;
    };

    /**
     * Chi tiết hàng hóa
     */
    items?: Array<{
      code: string;
      name: string;
      quantity: number;
      unit: string;
      price: number;
      totalAmount: number;
      taxPercent: number;
      taxAmount: number;
    }>;

    /**
     * Dữ liệu thô từ provider
     */
    rawData?: Record<string, any>;
  };
}
