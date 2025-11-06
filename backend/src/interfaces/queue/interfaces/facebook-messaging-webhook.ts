/**
 * Facebook Webhook Messaging Types
 */

export interface FacebookMessagingSender {
  id: string;
}

export interface FacebookMessagingRecipient {
  id: string;
}

export interface FacebookMessagingMessage {
  mid?: string;
  text?: string;
  attachments?: any[];
  [key: string]: any;
}

export interface FacebookMessagingDelivery {
  mids?: string[];
  watermark?: number;
  [key: string]: any;
}

export interface FacebookMessagingRead {
  watermark?: number;
  seq?: number;
  [key: string]: any;
}

export interface FacebookMessagingReferral {
  type?: string;
  ad_id?: string;
  source?: string;
  ads_context_data?: {
    post_id?: string;
    ad_title?: string;
    video_url?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Facebook Messaging Webhook Item
 * Mỗi item trong mảng messaging của entry
 */
export interface FacebookMessagingWebhook {
  sender?: FacebookMessagingSender;
  recipient?: FacebookMessagingRecipient;
  timestamp?: number;
  referral?: FacebookMessagingReferral;
  delivery?: FacebookMessagingDelivery;
  message?: FacebookMessagingMessage;
  read?: FacebookMessagingRead;
  [key: string]: any;
}

/**
 * Facebook Entry Change Item
 * Mỗi item trong mảng changes của entry
 */
export interface FacebookEntryChange {
  field?: string;
  value?: {
    item?: string;
    from?: {
      id?: string;
      name?: string;
    };
    post?: {
      id?: string;
      status_type?: string;
      is_published?: boolean;
      updated_time?: string;
      permalink_url?: string;
      promotion_status?: string;
    };
    verb?: string;
    message?: string;
    post_id?: string;
    parent_id?: string;
    comment_id?: string;
    created_time?: number;
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Facebook Entry
 * Mỗi item trong mảng entry của payload
 */
export interface FacebookWebhookEntry {
  id?: string;
  time?: number;
  changes?: FacebookEntryChange[];
  messaging?: FacebookMessagingWebhook[];
  [key: string]: any;
}

/**
 * Facebook Webhook Payload
 */
export interface FacebookWebhookPayload {
  object?: string;
  entry?: FacebookWebhookEntry[];
  [key: string]: any;
}
