/**
 * Generate Facebook profile picture URL
 * @param id - Facebook page ID, user ID, or any Facebook entity ID
 * @param type - Picture size type (default: 'large')
 * @returns Facebook Graph API picture URL
 */
export function getFacebookPictureUrl(id: string | number, type: 'small' | 'normal' | 'large' | 'square' = 'large'): string {
  return `https://graph.facebook.com/v23.0/${id}/picture?type=${type}`
}

/**
 * Generate Facebook profile picture URL with access token
 * @param id - Facebook page ID, user ID, or any Facebook entity ID
 * @param accessToken - Facebook access token
 * @param type - Picture size type (default: 'large')
 * @returns Facebook Graph API picture URL with access token
 */
export function getFacebookPictureUrlWithToken(
  id: string | number, 
  accessToken: string, 
  type: 'small' | 'normal' | 'large' | 'square' = 'large'
): string {
  return `https://graph.facebook.com/v23.0/${id}/picture?type=${type}&access_token=${accessToken}`
}

/**
 * Generate Facebook profile picture URL with access token
 * @param id - Facebook page ID, user ID, or any Facebook entity ID
 * @param accessToken - Facebook access token
 * @param type - Picture size type (default: 'large')
 * @returns Facebook Graph API picture URL with access token
 */
export function getFacebookProfilePictureUrlWithToken(
  psid: string, 
  accessToken: string, 
): string {
  return `https://graph.facebook.com/v20.0/${psid}?fields=profile_pic&access_token=${accessToken}`
}
