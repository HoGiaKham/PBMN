// src/features/facebook/assets/services.ts
import {
  FacebookAdCreative,
  FacebookAdImage,
  FacebookPagePost,
  FacebookResponse,
  FacebookVideo,
} from '@/features/facebook/types'
import { buildQueryParams, httpRequest } from '@/lib/server'
import {
  ListFacebookCreativesParams,
  ListFacebookImagesParams,
  ListFacebookPostsParams,
  ListFacebookVideosParams,
  UploadAssetParam,
} from '../dto'

/**
 * Lấy danh sách videos đã upload vào ad account (/{ad_account_id}/advideos)
 * GET /facebook/assets/videos
 */
export async function getVideos(
  params: Partial<ListFacebookVideosParams>,
): Promise<FacebookResponse<FacebookVideo>> {
  const query = buildQueryParams(params)
  return httpRequest('/facebook/assets/videos', { method: 'GET', query })
}

/**
 * Lấy danh sách images đã upload vào ad account (/{ad_account_id}/adimages)
 * GET /facebook/assets/images
 */
export async function getImages(
  params: Partial<ListFacebookImagesParams>,
): Promise<FacebookResponse<FacebookAdImage>> {
  const query = buildQueryParams(params)
  return httpRequest('/facebook/assets/images', { method: 'GET', query })
}

/**
 * Lấy danh sách Page posts phục vụ quảng cáo
 * (/{page_id}/promotable_posts hoặc nguồn khác theo `source`)
 * GET /facebook/assets/posts
 */
export async function getPagePosts(
  params: Partial<ListFacebookPostsParams>,
): Promise<FacebookResponse<FacebookPagePost>> {
  const query = buildQueryParams(params)
  return httpRequest('/facebook/assets/posts', { method: 'GET', query })
}

/**
 * Lấy danh sách ad creatives (/{ad_account_id}/adcreatives)
 * GET /facebook/assets/creatives
 */
export async function getCreatives(
  params: Partial<ListFacebookCreativesParams>,
): Promise<FacebookResponse<FacebookAdCreative>> {
  const query = buildQueryParams(params)
  return httpRequest('/facebook/assets/creatives', { method: 'GET', query })
}

export async function uploadAsset(body: UploadAssetParam) {
  return httpRequest('/facebook/assets/upload-asset', { method: 'POST', body })
}
