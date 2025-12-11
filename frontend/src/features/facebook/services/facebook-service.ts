import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult } from "@/lib/shared/types"
import type { FacebookRequestDto } from "../dto"
import type {
  FacebookAdAccount,
  FacebookAdAccountWithStatus,
  FacebookPage,
  FacebookResponse,
} from "../types"
import type { FacebookPageWithStatus } from "@/features/channel/types"

/**
 * Kết nối tài khoản bên ngoài mới (facebook, zalo, google)
 */
export async function connectAccount(data: { code: string }): Promise<HttpResult> {
  return httpRequest("/facebook/connect-account", { method: "POST", body: data })
}

/**
 * Lấy danh sách kênh theo tài khoản hiện tại
 */
export async function getFacebookPages(
  params: FacebookRequestDto,
): Promise<FacebookResponse<FacebookPage>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/pages`, { method: "GET", query })
}

/**
 * Lưu các trang facebook
 */
export const connectFacebookPages = async (
  accountId: string,
  pages: FacebookPageWithStatus[],
): Promise<HttpResult> => {
  return await httpRequest(`/facebook/pages/connect?accountId=${accountId}`, {
    method: "POST",
    body: pages,
  })
}

/**
 * Lấy danh sách tài khoản quảng cáo Facebook (ads accounts)
 */
export async function getFacebookAdAccounts(
  params: Partial<FacebookRequestDto>,
): Promise<FacebookResponse<FacebookAdAccount>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/ad-accounts`, { method: "GET", query })
}
/**
 * Lấy danh sách tài khoản quảng cáo Facebook (ads accounts)
 */
export async function connectFacebookAdAccounts(
  accountId: string,
  adAccounts: FacebookAdAccountWithStatus[],
): Promise<HttpResult> {
  return httpRequest(`/facebook/ad-accounts/connect?accountId=${accountId}`, {
    method: "POST",
    body: adAccounts,
  })
}

// Re-export webhook service functions for convenience
export {
  // Page webhook functions
  subscribePageWebhook,
  unsubscribePageWebhook,
  checkPageWebhookStatus,
  subscribePageWebhookWithDefaults,

  // Ad account webhook functions
  subscribeAdAccountsWebhook,
  subscribeAdAccountsWebhookWithDefaults,

  // Constants and types
  FACEBOOK_WEBHOOK_FIELDS,
  type WebhookSubscriptionDto,
  type WebhookUnsubscriptionDto,
  type WebhookSubscriptionResponse,
  type AdAccountWebhookSubscriptionDto,
  type AdAccountWebhookBatchResponse,
} from "./facebook-webhook.service"

// Export webhook status enum and labels for consistent usage
export { ChannelWebhookStatusEnum } from "@/lib/shared/enums"
export { CHANNEL_WEBHOOK_STATUS_LABELS } from "@/lib/shared/options"
