import { FacebookResponse } from '@/features/facebook/types'
import { buildQueryParams, httpRequest } from '@/lib/server'
import { FacebookCampaign } from '../types'
import { CreateFacebookCampaignDto, ListFacebookCampaignsDto } from '../dto'

/**
 * Lấy danh sách campaigns của 1 account Facebook
 * @param accountId - ID tài khoản quảng cáo Facebook lưu trong nội bộ hệ thống
 * @param params - Các tham số filter & paging (theo ListFacebookCampaignsDto)
 */
export async function getCampaigns(
  params: Partial<ListFacebookCampaignsDto>,
): Promise<FacebookResponse<FacebookCampaign>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/campaigns`, { method: 'GET', query })
}

/**
 * Tạo mới 1 Facebook Campaign
 * @param payload - Dữ liệu tạo campaign (CreateFacebookCampaignDto)
 * @returns { id: string } - ID campaign vừa tạo từ server
 */
export async function createCampaign(payload: CreateFacebookCampaignDto): Promise<{ id: string }> {
  return httpRequest(`/facebook/campaigns`, { method: 'POST', body: payload })
}
