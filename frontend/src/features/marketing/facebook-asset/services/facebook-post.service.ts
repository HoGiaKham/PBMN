import type { FacebookPagePost, FacebookResponse } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import type { ListFacebookPostsDto } from "../dto"
import type { FacebookRequestDto } from "@/features/facebook/dto"

/**
 * Lấy danh sách Page posts phục vụ quảng cáo
 * (/{page_id}/promotable_posts hoặc nguồn khác theo `source`)
 * GET /facebook/posts
 */
export async function getPagePosts(
  params: Partial<ListFacebookPostsDto>,
): Promise<FacebookResponse<FacebookPagePost>> {
  const query = buildQueryParams(params)
  return httpRequest("/facebook/posts", { method: "GET", query })
}

/**
 * Lấy danh sách Page posts phục vụ quảng cáo
 * (/{page_id}/promotable_posts hoặc nguồn khác theo `source`)
 * GET /facebook/posts
 */
export async function getPostDetail(
  postId: string,
  params: Partial<FacebookRequestDto>,
): Promise<FacebookPagePost> {
  const query = buildQueryParams(params)
  return httpRequest(`/facebook/posts/${postId}`, { method: "GET", query })
}
