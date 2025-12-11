/**
 * GHN Webhook Payload
 */
export interface GHNWebhookPayload {
  CODAmount: number;
  CODTransferDate: string | null;
  ClientOrderCode: string;
  ConvertedWeight: number;
  Description: string;
  Fee: {
    CODFailedFee: number;
    CODFee: number;
    Coupon: number;
    DeliverRemoteAreasFee: number;
    DeliverRemoteAreasFeeReturn: number;
    DocumentReturn: number;
    DoubleCheck: number;
    DoubleCheckDeliver: number;
    Insurance: number;
    MainService: number;
    PickRemoteAreasFee: number;
    PickRemoteAreasFeeReturn: number;
    R2S: number;
    Return: number;
    ReturnAgain: number;
    StationDO: number;
    StationPU: number;
    Total: number;
  };
  Height: number;
  IsPartialReturn: boolean;
  Length: number;
  OrderCode: string;
  PartialReturnCode: string;
  PaymentType: number;
  PodURL: string;
  Reason: string;
  ReasonCode: string;
  ShipperName: string;
  ShipperPhone: string;
  ShopID: number;
  Status: string;
  Time: string;
  TotalFee: number;
  Type: string;
  Warehouse: string;
  Weight: number;
  Width: number;
}

/**
 * GHTK Webhook Payload
 */
export interface GHTKWebhookPayload {
  [key: string]: any;
}

/**
 * SPX Webhook Payload
 */
export interface SPXWebhookPayload {
  [key: string]: any;
}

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

/**
 * Shipping Webhook Job Data
 */
export interface ShippingWebhookJob<T = any> {
  provider: "ghn" | "ghtk" | "spx" | "viettel_post";
  payload: T;
  webhookLogId?: string;
}

export type GHNWebhookJob = ShippingWebhookJob<GHNWebhookPayload>;
export type GHTKWebhookJob = ShippingWebhookJob<GHTKWebhookPayload>;
export type SPXWebhookJob = ShippingWebhookJob<SPXWebhookPayload>;
export type ViettelPostWebhookJob =
  ShippingWebhookJob<ViettelPostWebhookPayload>;
