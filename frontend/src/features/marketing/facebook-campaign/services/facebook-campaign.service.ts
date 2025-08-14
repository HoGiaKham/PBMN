import { FacebookResponse } from "@/features/facebook/types";
import { buildQueryParams, httpRequest } from "@/lib";
import { FacebookCampaign } from "../types";
import { ListFacebookCampaignsDto } from "../dto";

/**
 * Lấy danh sách campaigns của 1 account Facebook
 * @param accountId - ID tài khoản quảng cáo Facebook lưu trong nội bộ hệ thống
 * @param params - Các tham số filter & paging (theo ListFacebookCampaignsDto)
 */
export async function getCampaigns(params: Partial<ListFacebookCampaignsDto>): Promise<FacebookResponse<FacebookCampaign>> {
	const query = buildQueryParams(params);
	return httpRequest(`/facebook/campaigns`, { method: "GET", query });
}
