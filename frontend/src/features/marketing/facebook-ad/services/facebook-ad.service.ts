import { FacebookResponse } from "@/features/facebook/types";
import { buildQueryParams, httpRequest } from "@/lib/server";
import { ListFacebookAdsDto } from "../dto";
import { FacebookAd } from "../types";

/**
 * Lấy danh sách ads (quảng cáo) của 1 account Facebook
 * @param params - Các tham số filter & paging (theo ListFacebookAdsDto)
 */
export async function getAds(params: Partial<ListFacebookAdsDto>): Promise<FacebookResponse<FacebookAd>> {
  const query = buildQueryParams(params);
  return httpRequest(`/facebook/ads`, { method: "GET", query });
}
