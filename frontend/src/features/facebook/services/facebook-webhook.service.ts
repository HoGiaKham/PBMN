import { ChannelWebhookStatusEnum } from "@/features/channel/types/enums/channel-webhook-status.enum"
import { buildQueryParams, httpRequest } from "@/lib/server"

// ==========================================
// DTOs for Page Webhooks
// ==========================================

export interface WebhookSubscriptionDto {
  pageId: string
  accessToken: string
  subscribedFields?: string[]
  callbackUrl?: string
}

export interface WebhookUnsubscriptionDto {
  pageId: string
  accessToken: string
}

export interface WebhookSubscriptionResponse {
  success: boolean
  message: string
  pageId: string
  subscribedFields?: string[]
  webhookStatus?: ChannelWebhookStatusEnum
  subscribedApps?: Array<{
    id: string
    name: string
    subscribedFields: string[]
  }>
  activeConnections?: number
}

// ==========================================
// DTOs for Ad Account Webhooks
// ==========================================

export interface AdAccountWebhookSubscriptionDto {
  adAccountIds: string[]
  accessToken: string
  subscribedFields?: string[]
}

export interface AdAccountWebhookBatchResponse {
  success: boolean
  message: string
  adAccountIds: string[]
  subscribedFields?: string[]
  results?: Array<{
    code: number
    body: any
    headers?: any
  }>
}

// ==========================================
// Page Webhook APIs
// ==========================================

/**
 * [POST] /facebook/webhook/subscribe
 * Subscribe to Facebook page webhooks with custom fields
 * @param dto - Webhook subscription data
 * @returns WebhookSubscriptionResponse
 */
export async function subscribePageWebhook(
  dto: WebhookSubscriptionDto,
): Promise<WebhookSubscriptionResponse> {
  return httpRequest("/facebook/webhook/subscribe", {
    method: "POST",
    body: dto,
  })
}

/**
 * [DELETE] /facebook/webhook/unsubscribe
 * Unsubscribe from Facebook page webhooks
 * @param dto - Webhook unsubscription data
 * @returns WebhookSubscriptionResponse
 */
export async function unsubscribePageWebhook(
  dto: WebhookUnsubscriptionDto,
): Promise<WebhookSubscriptionResponse> {
  return httpRequest("/facebook/webhook/unsubscribe", {
    method: "DELETE",
    body: dto,
  })
}

/**
 * [GET] /facebook/webhook/status/:pageId
 * Check webhook subscription status for a Facebook page
 * @param pageId - Facebook page ID
 * @param accessToken - Facebook access token
 * @returns WebhookSubscriptionResponse
 */
export async function checkPageWebhookStatus(
  pageId: string,
  accessToken: string,
): Promise<WebhookSubscriptionResponse> {
  const query = buildQueryParams({ accessToken })
  return httpRequest(`/facebook/webhook/status/${pageId}`, {
    method: "GET",
    query,
  })
}

// ==========================================
// Ad Account Webhook APIs
// ==========================================

/**
 * [POST] /facebook/webhook/ad-accounts/subscribe
 * Subscribe to webhooks for multiple Ad Accounts using batch API
 * @param dto - Ad Account webhook subscription data
 * @returns AdAccountWebhookBatchResponse
 */
export async function subscribeAdAccountsWebhook(
  dto: AdAccountWebhookSubscriptionDto,
): Promise<AdAccountWebhookBatchResponse> {
  return httpRequest("/facebook/webhook/ad-accounts/subscribe", {
    method: "POST",
    body: dto,
  })
}

// ==========================================
// Webhook Fields Constants
// ==========================================

export const FACEBOOK_WEBHOOK_FIELDS = {
  // Default fields for page webhooks
  PAGE_DEFAULT: [
    "messages",
    "messaging_postbacks",
    "message_deliveries",
    "messaging_referrals",
    "messaging_optins",
    "messaging_account_linking",
    "messaging_customer_information",
    "message_edits",
    "message_echoes",
    "message_reads",
    "messaging_handovers",
    "marketing_message_echoes",
    "feed",
    "members",
    "page_upcoming_change",
    "page_change_proposal",
    "name",
    "personal_info",
    "picture",
    "phone",
    "videos",
    "general_info",
    "general_manager",
  ],

  // Default fields for ad account webhooks
  AD_ACCOUNT_DEFAULT: [
    "adaccount",
    "adcampaign",
    "adset",
    "ad",
    "ad_recommendations",
    "ads_async_creation_request",
    "creative_fatigue",
    "in_process_ad_objects",
    "product_set_issue",
    "with_issues_ad_objects",
  ],
} as const

// ==========================================
// Helper Functions
// ==========================================

/**
 * Subscribe to page webhook with default fields
 * @param pageId - Facebook page ID
 * @param accessToken - Facebook access token
 * @param subscribedFields - Optional custom fields
 * @returns WebhookSubscriptionResponse
 */
export async function subscribePageWebhookWithDefaults(
  pageId: string,
  accessToken: string,
  subscribedFields?: string[],
): Promise<WebhookSubscriptionResponse> {
  return subscribePageWebhook({
    pageId,
    accessToken,
    subscribedFields: subscribedFields || [...FACEBOOK_WEBHOOK_FIELDS.PAGE_DEFAULT],
  })
}

/**
 * Subscribe to ad accounts webhook with default fields
 * @param adAccountIds - Array of ad account IDs
 * @param accessToken - Facebook access token
 * @param subscribedFields - Optional custom fields
 * @returns AdAccountWebhookBatchResponse
 */
export async function subscribeAdAccountsWebhookWithDefaults(
  adAccountIds: string[],
  accessToken: string,
  subscribedFields?: string[],
): Promise<AdAccountWebhookBatchResponse> {
  return subscribeAdAccountsWebhook({
    adAccountIds,
    accessToken,
    subscribedFields: subscribedFields || [...FACEBOOK_WEBHOOK_FIELDS.AD_ACCOUNT_DEFAULT],
  })
}
