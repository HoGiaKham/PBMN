/**
 * Kết quả xuất hóa đơn VAT
 */
export interface SendVatInvoicesResult {
  success: boolean;
  results: { 
    id: string; 
    success: boolean; 
    message: string;
    errorCode?: string;
  }[];
}
