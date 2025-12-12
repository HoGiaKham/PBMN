import type { FacebookCampaign, FacebookResponse } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import type { CreateFacebookCampaignDto, ListFacebookCampaignsDto } from "../dto"
import type {
  CampaignChildrenResult,
  GetCampaignChildrenParams,
} from "../dto/get-campaign-children.dto"
import type { FacebookRequestDto, UpdateFacebookCampaignStatusDto } from "@/features/facebook/dto"
import type { HttpResult } from "@/lib/shared/types"

/**
 * Lấy danh sách campaigns của 1 account Facebook
 * @param accountId - ID tài khoản quảng cáo Facebook lưu trong nội bộ hệ thống
 * @param params - Các tham số filter & paging (theo ListFacebookCampaignsDto)
 */
export async function getCampaigns(
  params: Partial<ListFacebookCampaignsDto>,
): Promise<FacebookResponse<FacebookCampaign>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/campaigns`, { method: "GET", query })
}

/**
 * Lấy danh sách campaigns của 1 account Facebook
 * @param accountId - ID tài khoản quảng cáo Facebook lưu trong nội bộ hệ thống
 * @param params - Các tham số filter & paging (theo ListFacebookCampaignsDto)
 */
export async function getCampaignDetail(
  campaignId: string,
  params: Partial<FacebookRequestDto>,
): Promise<FacebookCampaign> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/campaigns/${campaignId}`, { method: "GET", query })
}

/**
 * Tạo mới 1 Facebook Campaign
 * @param payload - Dữ liệu tạo campaign (CreateFacebookCampaignDto)
 * @returns { id: string } - ID campaign vừa tạo từ server
 */
export async function createCampaign(payload: CreateFacebookCampaignDto): Promise<{ id: string }> {
  return httpRequest(`/facebook/campaigns`, { method: "POST", body: payload })
}

/**
 * Tạo mới 1 Facebook Campaign
 * @param payload - Dữ liệu tạo campaign (CreateFacebookCampaignDto)
 * @returns { id: string } - ID campaign vừa tạo từ server
 */
export async function updateCampaignStatus(
  payload: UpdateFacebookCampaignStatusDto,
): Promise<HttpResult> {
  return httpRequest(`/facebook/campaigns/${payload.requestId}/status`, {
    method: "PUT",
    body: payload,
  })
}

export async function getCampaignChildren(
  params: GetCampaignChildrenParams,
): Promise<CampaignChildrenResult> {
  const query = buildQueryParams(params)
  return await httpRequest(`/facebook/campaigns/${params.campaignId}/children`, {
    method: "GET",
    query,
  })
}
