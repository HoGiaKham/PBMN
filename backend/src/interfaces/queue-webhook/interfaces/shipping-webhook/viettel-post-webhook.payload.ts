/**
 * Viettel Post Webhook Payload
 */
export interface ViettelPostWebhookPayload {
  DATA: {
    ORDER_NUMBER: string;
    ORDER_REFERENCE: string;
    ORDER_STATUSDATE: string;
    ORDER_STATUS: number;
    STATUS_NAME: string;
    LOCALION_CURRENTLY: string;
    NOTE: string | null;
    MONEY_COLLECTION: number;
    MONEY_FEECOD: number;
    MONEY_TOTALFEE: number;
    MONEY_TOTAL: number;
    MONEY_TOTALVAT: number;
    EXPECTED_DELIVERY: string | null;
    PRODUCT_WEIGHT: number;
    ORDER_SERVICE: string;
    ORDER_SERVICE_ADD: string | null;
    ORDER_PAYMENT: number;
    EXPECTED_DELIVERY_DATE: string | null;
    DETAIL: Array<{
      CODE: string;
      VALUE: number;
    }>;
    VOUCHER_VALUE: number;
    MONEY_COLLECTION_ORIGIN: number;
    EMPLOYEE_NAME: string | null;
    EMPLOYEE_PHONE: string | null;
    IS_RETURNING: boolean;
    POD: string | null;
    REASON_CODE: number | null;
    RECEIVER_FULLNAME: string | null;
    ORDER_NOTE: string | null;
    GROUPADDRESS_ID: number;
    LOCATION_CURRENTLY: string | null;
  };
  TOKEN: string;
}

