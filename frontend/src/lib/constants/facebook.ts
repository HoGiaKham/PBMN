/**
 * ===============================
 * CẤU HÌNH CHUNG CHO FACEBOOK API
 * ===============================
 */

/** Base URL của Facebook */
export const FACEBOOK_BASE_URL = "https://www.facebook.com"

/** Base URL của Facebook Graph API */
export const FACEBOOK_GRAPH_API_BASE = "https://graph.facebook.com"

/** Phiên bản Facebook Graph API đang sử dụng */
export const FACEBOOK_GRAPH_API_VERSION = "v23.0"

/** URL gốc có kèm phiên bản API */
export const FACEBOOK_GRAPH_API_URL = `${FACEBOOK_GRAPH_API_BASE}/${FACEBOOK_GRAPH_API_VERSION}`

/** OAuth Dialog URL */
export const FACEBOOK_OAUTH_DIALOG_URL = `${FACEBOOK_BASE_URL}/${FACEBOOK_GRAPH_API_VERSION}/dialog/oauth`

/**
 * ===============================
 * HELPER FUNCTIONS
 * ===============================
 */

/**
 * Generate Facebook picture URL
 * @param id - Facebook page ID, user ID, or any Facebook entity ID
 * @param type - Picture size type (default: 'large')
 * @returns Facebook Graph API picture URL
 */
export function getFacebookPictureUrl(
  id: string | number,
  type: "small" | "normal" | "large" | "square" = "large",
): string {
  return `${FACEBOOK_GRAPH_API_URL}/${id}/picture?type=${type}`
}

/**
 * Generate Facebook picture URL with access token
 * @param id - Facebook page ID, user ID, or any Facebook entity ID
 * @param accessToken - Facebook access token
 * @param type - Picture size type (default: 'large')
 * @returns Facebook Graph API picture URL with access token
 */
export function getFacebookPictureUrlWithToken(
  id: string | number,
  accessToken: string,
  type: "small" | "normal" | "large" | "square" = "large",
): string {
  return `${FACEBOOK_GRAPH_API_URL}/${id}/picture?type=${type}&access_token=${accessToken}`
}

