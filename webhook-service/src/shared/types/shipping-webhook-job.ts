export interface ShippingWebhookJob {
  source: "ghn" | "ghtk" | "spx" | "viettel-post";
  payload: any;
  webhookLogId: string;
  type: string; // Event type from the shipping provider
}

