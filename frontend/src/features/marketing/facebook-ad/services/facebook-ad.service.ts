import type { FacebookAd, FacebookResponse } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import type { ListFacebookAdsDto } from "../dto"
import type { QuickAdsDto } from "../dto/quick-ads.dto"
import type { HttpResult } from "@/lib/shared/types"
import type { UpdateFacebookCampaignStatusDto } from "@/features/facebook/dto"

/**
 * Lấy danh sách ads (quảng cáo) của 1 account Facebook
 * @param params - Các tham số filter & paging (theo ListFacebookAdsDto)
 */
export async function getAds(
  params: Partial<ListFacebookAdsDto>,
): Promise<FacebookResponse<FacebookAd>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/ads`, { method: "GET", query })
}

/**
 * Lấy danh sách ads (quảng cáo) của 1 account Facebook
 * @param params - Các tham số filter & paging (theo ListFacebookAdsDto)
 */
export async function createQuickAds(params: Partial<QuickAdsDto>): Promise<HttpResult> {
  return httpRequest(`/facebook/ads/create-quick-ads`, {
    method: "POST",
    body: params,
  })
}

/**
 * Tạo mới 1 Facebook Campaign
 * @param payload - Dữ liệu tạo campaign (CreateFacebookCampaignDto)
 * @returns { id: string } - ID campaign vừa tạo từ server
 */
export async function updateAdStatus(
  payload: UpdateFacebookCampaignStatusDto,
): Promise<HttpResult> {
  return httpRequest(`/facebook/ads/${payload.requestId}/status`, { method: "PUT", body: payload })
}
