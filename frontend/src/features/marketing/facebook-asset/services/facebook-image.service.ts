// src/features/facebook/assets/services.ts
import type { FacebookRequestDto } from "@/features/facebook/dto"
import type { FacebookAdImage, FacebookResponse } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import type { FacebookUploadAssetDto } from "../dto"

/**
 * Lấy danh sách images đã upload vào ad account (/{ad_account_id}/adimages)
 * GET /facebook/images
 */
export async function getImages(
  params: Partial<FacebookRequestDto>,
): Promise<FacebookResponse<FacebookAdImage>> {
  const query = buildQueryParams(params)
  return httpRequest("/facebook/images", { method: "GET", query })
}

export async function uploadImages(body: FacebookUploadAssetDto) {
  return httpRequest("/facebook/images/upload", { method: "POST", body })
}
