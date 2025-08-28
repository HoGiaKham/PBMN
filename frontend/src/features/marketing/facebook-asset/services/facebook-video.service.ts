import { FacebookResponse, FacebookVideo } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import { ListFacebookVideosParams, UploadAssetParam } from "../dto"

/**
 * Lấy danh sách videos đã upload vào ad account (/{ad_account_id}/advideos)
 * GET /facebook/videos
 */
export async function getVideos(
  params: Partial<ListFacebookVideosParams>,
): Promise<FacebookResponse<FacebookVideo>> {
  const query = buildQueryParams(params)
  return httpRequest("/facebook/videos", { method: "GET", query })
}

export async function uploadVideos(body: UploadAssetParam) {
  return httpRequest("/facebook/videos/upload", { method: "POST", body })
}
