import { FacebookAdset, FacebookResponse } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import { ListFacebookAdsetsDto } from "../dto"
import { FacebookRequestDto, UpdateFacebookCampaignStatusDto } from "@/features/facebook/dto"
import { HttpResult } from "@/lib/shared/types"

/**
 * Lấy danh sách adsets của 1 account Facebook
 * @param params - Các tham số filter & paging (theo ListFacebookAdsetsDto)
 */
export async function getAdsets(
  params: Partial<ListFacebookAdsetsDto>,
): Promise<FacebookResponse<FacebookAdset>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/adsets`, { method: "GET", query })
}

/**
 * Lấy danh sách campaigns của 1 account Facebook
 * @param accountId - ID tài khoản quảng cáo Facebook lưu trong nội bộ hệ thống
 * @param params - Các tham số filter & paging (theo ListFacebookCampaignsDto)
 */
export async function getAdsetDetail(
  adsetId: string,
  params: Partial<FacebookRequestDto>,
): Promise<FacebookAdset> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/campaigns/${adsetId}`, { method: "GET", query })
}

/**
 * Tạo mới 1 Facebook Campaign
 * @param payload - Dữ liệu tạo campaign (CreateFacebookCampaignDto)
 * @returns { id: string } - ID campaign vừa tạo từ server
 */
export async function updateAdsetStatus(
  payload: UpdateFacebookCampaignStatusDto,
): Promise<HttpResult> {
  return httpRequest(`/facebook/adsets/${payload.requestId}/status`, {
    method: "PUT",
    body: payload,
  })
}
