export interface ShippingWebhookJob {
  provider: "ghn" | "ghtk" | "spx" | "viettel_post";
  payload: any;
  webhookLogId?: string;
}

