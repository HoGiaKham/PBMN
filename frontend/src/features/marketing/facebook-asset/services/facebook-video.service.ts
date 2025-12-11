import type { FacebookRequestDto } from "@/features/facebook/dto"
import type { FacebookResponse, FacebookVideo } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import type { FacebookUploadAssetDto } from "../dto"

/**
 * Lấy danh sách videos đã upload vào ad account (/{ad_account_id}/advideos)
 * GET /facebook/videos
 */
export async function getVideos(
  params: Partial<FacebookRequestDto>,
): Promise<FacebookResponse<FacebookVideo>> {
  const query = buildQueryParams(params)
  return httpRequest("/facebook/videos", { method: "GET", query })
}

export async function uploadVideos(body: FacebookUploadAssetDto) {
  return httpRequest("/facebook/videos/upload", { method: "POST", body })
}
