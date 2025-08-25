import { FacebookPagePost, FacebookResponse } from '@/features/facebook/types'
import { buildQueryParams, httpRequest } from '@/lib/server'
import { ListFacebookPostsParams } from '../dto'

/**
 * Lấy danh sách Page posts phục vụ quảng cáo
 * (/{page_id}/promotable_posts hoặc nguồn khác theo `source`)
 * GET /facebook/posts
 */
export async function getPagePosts(
  params: Partial<ListFacebookPostsParams>,
): Promise<FacebookResponse<FacebookPagePost>> {
  const query = buildQueryParams(params)
  return httpRequest('/facebook/posts', { method: 'GET', query })
}
