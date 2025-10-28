import { useQuery } from "@tanstack/react-query"

const FACEBOOK_GRAPH_API_URL = "https://graph.facebook.com/v23.0"

/**
 * Fetch profile picture trực tiếp từ Facebook Graph API
 */
const fetchProfilePictureFromFacebook = async (
  psid: string,
  accessToken: string,
): Promise<string | null> => {
  try {
    const url = `${FACEBOOK_GRAPH_API_URL}/${psid}?fields=profile_pic&access_token=${accessToken}`
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`Failed to fetch profile picture: ${response.statusText}`)
    }

    const data = await response.json()
    return data.profile_pic || null
  } catch {
    return null
  }
}

/**
 * Hook để lấy Facebook profile picture trực tiếp từ Facebook API
 * 
 * @param psid - Page-Scoped ID của user
 * @param accessToken - Page Access Token để gọi Facebook API
 * @returns Query result với profile picture URL
 */
export const useFacebookProfilePicture = (
  psid: string | undefined,
  accessToken: string | undefined,
) => {
  return useQuery({
    queryKey: ["facebook-profile-picture", psid, accessToken],
    queryFn: () => {
      if (!psid || !accessToken) {
        return Promise.resolve(null)
      }
      return fetchProfilePictureFromFacebook(psid, accessToken)
    },
    enabled: !!psid && !!accessToken,
    staleTime: 1000 * 60 * 60, // 1 hour
    gcTime: 1000 * 60 * 60 * 2, // 2 hours (cacheTime renamed to gcTime in newer versions)
    retry: 1,
  })
}

