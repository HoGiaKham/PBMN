/**
 * ViettelPost Create Order Response DTO
 */
export interface VTPCreateOrderResponse {
  status: number;
  error: boolean;
  message: string;
  data: {
    ORDER_NUMBER: string;
    MONEY_COLLECTION: number;
    EXCHANGE_WEIGHT: number;
    MONEY_TOTAL: number;
    MONEY_TOTAL_FEE: number;
    MONEY_FEE: number;
    MONEY_COLLECTION_FEE: number;
    MONEY_OTHER_FEE: number;
    MONEY_VAS: number;
    MONEY_VAT: number;
    KPI_HT: number;
    RECEIVER_PROVINCE: number;
    RECEIVER_DISTRICT: number;
    RECEIVER_WARDS: number;
  };
}

