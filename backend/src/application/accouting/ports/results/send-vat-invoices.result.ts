/**
 * Kết quả cập nhật vận đơn
 */
export interface SendVatInvoicesResult {
  success: boolean;
  results: { id: string, success: boolean, message: string }[];
}
