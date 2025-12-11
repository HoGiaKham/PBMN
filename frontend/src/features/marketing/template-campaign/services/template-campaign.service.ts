import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type { FilterTemplateCampaignDto, TemplateCampaignDto } from "../dto"
import type { TemplateCampaign } from "../types/template-campaign.type"

// Lấy danh sách template campaign (có phân trang)
export async function getTemplateCampaigns(
  query: FilterTemplateCampaignDto = {},
): Promise<PaginatedResult<TemplateCampaign>> {
  const q = buildQueryParams(query)
  return httpRequest(`/template-campaign`, {
    method: "GET",
    query: q,
  })
}

// Lấy chi tiết 1 template campaign
export async function getTemplateCampaign(id: string): Promise<TemplateCampaign> {
  return httpRequest(`/template-campaign/${id}`, { method: "GET" })
}

// Tạo mới hoặc cập nhật (dùng createOrUpdate backend đã viết)
export async function createOrUpdateTemplateCampaign(
  dto: TemplateCampaignDto,
): Promise<TemplateCampaign> {
  return httpRequest(`/template-campaign`, {
    method: "POST",
    body: dto,
  })
}

// Xóa 1 template campaign
export async function deleteTemplateCampaign(id: string): Promise<HttpResult> {
  return httpRequest(`/template-campaign/${id}`, { method: "DELETE" })
}
