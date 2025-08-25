import { httpRequest } from '@/lib/server'
import { HttpResult } from '@/lib/types'
import { ConnectFacebookPageDto } from '../dto'
import { FacebookAdAccount, FacebookAdAccountWithStatus, FacebookPage, FacebookPageWithStatus, FacebookResponse } from '../types'

/**
 * Kết nối tài khoản bên ngoài mới (facebook, zalo, google)
 */
export async function connectAccount(data: { code: string }): Promise<HttpResult> {
  return httpRequest('/facebook/connect-account', {
    method: 'POST',
    body: data,
  })
}

/**
 * Lấy danh sách kênh theo tài khoản hiện tại
 */
export async function getFacebookPages(
  accessToken: string,
): Promise<FacebookResponse<FacebookPage>> {
  return httpRequest(`/facebook/pages?accessToken=${accessToken}`, {
    method: 'GET',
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
    method: 'POST',
    body: pages,
  })
}

/**
 * Lấy danh sách tài khoản quảng cáo Facebook (ads accounts)
 */
export async function getFacebookAdAccounts(
  accessToken: string,
): Promise<FacebookResponse<FacebookAdAccount>> {
  return httpRequest(`/facebook/ad-accounts?accessToken=${accessToken}`, {
    method: 'GET',
  })
}

/**
 * Lấy danh sách tài khoản quảng cáo Facebook (ads accounts)
 */
export async function connectFacebookAdAccounts(
  accountId: number,
  adAccounts: FacebookAdAccountWithStatus[],
): Promise<HttpResult> {
  return httpRequest(`/facebook/ad-accounts/connect?accountId=${accountId}`, {
    method: 'POST',
    body: adAccounts,
  })
}
