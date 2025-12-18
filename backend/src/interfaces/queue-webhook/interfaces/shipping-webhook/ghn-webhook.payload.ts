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

