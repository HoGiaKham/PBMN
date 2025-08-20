import { FacebookResponse } from '@/features/facebook/types'
import { buildQueryParams, httpRequest } from '@/lib/server'
import { ListFacebookAdsDto } from '../dto'
import { QuickAdsDto } from '../dto/quick-ads.dto'
import { FacebookAd } from '../types'
import { HttpResult } from '@/lib/types'

/**
 * Lấy danh sách ads (quảng cáo) của 1 account Facebook
 * @param params - Các tham số filter & paging (theo ListFacebookAdsDto)
 */
export async function getAds(
  params: Partial<ListFacebookAdsDto>,
): Promise<FacebookResponse<FacebookAd>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/ads`, { method: 'GET', query })
}

/**
 * Lấy danh sách ads (quảng cáo) của 1 account Facebook
 * @param params - Các tham số filter & paging (theo ListFacebookAdsDto)
 */
export async function createQuickAds(params: Partial<QuickAdsDto>): Promise<HttpResult> {
  return httpRequest(`/facebook/ads/create-quick-ads`, {
    method: 'POST',
    body: params,
  })
}
