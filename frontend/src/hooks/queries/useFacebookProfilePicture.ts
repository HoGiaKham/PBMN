import { useQuery } from "@tanstack/react-query"

interface FacebookProfilePicResponse {
  id: string
  profile_pic?: string
}

/**
 * Fetch Facebook profile picture URL
 * @param psid - Facebook Page-Scoped ID
 * @param accessToken - Facebook access token
 * @returns Profile picture URL or null
 */
async function fetchFacebookProfilePicture(
  psid: string,
  accessToken: string,
): Promise<string | null> {
  try {
    const url = `https://graph.facebook.com/v20.0/${psid}?fields=profile_pic&access_token=${accessToken}`
    const response = await fetch(url)

    if (!response.ok) {
      return null
    }

    const data: FacebookProfilePicResponse = await response.json()

    return data.profile_pic || null
  } catch {
    return null
  }
}

/**
 * Hook to get Facebook profile picture with caching
 * @param psid - Facebook Page-Scoped ID
 * @param accessToken - Facebook access token (optional)
 * @returns Profile picture URL or fallback
 */
export function useFacebookProfilePicture(psid?: string, accessToken?: string) {
  return useQuery({
    queryKey: ["facebook-profile-picture", psid],
    queryFn: () => {
      if (!psid || !accessToken) {
        return Promise.resolve(null)
      }
      return fetchFacebookProfilePicture(psid, accessToken)
    },
    enabled: !!psid && !!accessToken,
    staleTime: 1000 * 60 * 60 * 24, // Cache for 24 hours
    gcTime: 1000 * 60 * 60 * 24 * 7, // Keep in cache for 7 days
    retry: 1, // Only retry once on failure
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  })
}

