import { buildQueryParams, httpRequest } from "@/lib/server"
import { HttpResult } from "@/lib/shared/types"
import {
  FacebookAdAccount,
  FacebookAdAccountWithStatus,
  FacebookPage,
  FacebookPageWithStatus,
  FacebookResponse,
} from "../types"
import { FacebookRequestDto } from "../dto"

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
 * Kiểm tra trạng thái webhook của 1 Page (channel)
 */
export async function checkFacebookPageWebhook(
  channelId: number,
): Promise<{ status: string; message: string }> {
  return httpRequest(`/facebook/pages/${channelId}/check-webhook`, {
    method: "GET",
  })
}

/**
 * Lưu các trang facebook
 */
export const connectFacebookPages = async (
  accountId: number,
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
  accountId: number,
  adAccounts: FacebookAdAccountWithStatus[],
): Promise<HttpResult> {
  return httpRequest(`/facebook/ad-accounts/connect?accountId=${accountId}`, {
    method: "POST",
    body: adAccounts,
  })
}
