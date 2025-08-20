import { FacebookResponse } from '@/features/facebook/types'
import { buildQueryParams, httpRequest } from '@/lib/server'
import { FacebookAdset } from '../types'
import { ListFacebookAdsetsDto } from '../dto'

/**
 * Lấy danh sách adsets của 1 account Facebook
 * @param params - Các tham số filter & paging (theo ListFacebookAdsetsDto)
 */
export async function getAdsets(
  params: Partial<ListFacebookAdsetsDto>,
): Promise<FacebookResponse<FacebookAdset>> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/adsets`, { method: 'GET', query })
}
