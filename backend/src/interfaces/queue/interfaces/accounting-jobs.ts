
/**
 * Job interface cho Telesale Queue
 * Cấu trúc gần với TelesalesTaskEntity để dễ dàng map sang DTO
 */
export interface AccountingVatInvoiceLogJob {
  successOrders: {
    id: string;
    success: boolean;
    message?: string;
  }[];
  
  failedOrders: {
    id: string;
    success: boolean;
    message?: string;
  }[];

  userId: string;
} 