// src/features/facebook/assets/services.ts
import { FacebookAdImage, FacebookResponse } from '@/features/facebook/types'
import { buildQueryParams, httpRequest } from '@/lib/server'
import { ListFacebookImagesParams, UploadAssetParam } from '../dto'

/**
 * Lấy danh sách images đã upload vào ad account (/{ad_account_id}/adimages)
 * GET /facebook/images
 */
export async function getImages(
  params: Partial<ListFacebookImagesParams>,
): Promise<FacebookResponse<FacebookAdImage>> {
  const query = buildQueryParams(params)
  return httpRequest('/facebook/images', { method: 'GET', query })
}

export async function uploadImages(body: UploadAssetParam) {
  return httpRequest('/facebook/images/upload', { method: 'POST', body })
}
