/**
 * Ladi Page Webhook Interfaces
 */

export interface LadiPageWebhookPayload {
  name: string;
  phone: string;
  message: string;
  ladi_form_id: string;
  ip: string;
  message_id: string;
  message_time: string;
  user_agent: string;
  event_id: string;
  link: string;
  url_page: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  variant_url: string | null;
  variant_content: string | null;
}

export interface LadiPageWebhookJob {
  payload: LadiPageWebhookPayload;
  webhookLogId?: string;
}

