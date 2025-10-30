import { useQuery } from "@tanstack/react-query"
import { FACEBOOK_PROFILE_PICTURE_KEY } from "@/lib/constants/query-key"

/**
 * Fetch profile picture qua Next.js API route (server-side caching)
 */
const fetchProfilePictureFromServer = async (
  psid: string,
  accessToken: string,
): Promise<string | null> => {
  try {
    const url = `/api/facebook/profile-picture?psid=${encodeURIComponent(psid)}&accessToken=${encodeURIComponent(accessToken)}`
    const response = await fetch(url)

    if (!response.ok) {
      return null
    }

    const data = await response.json()
    return data.profilePictureUrl || null
  } catch {
    return null
  }
}

/**
 * Hook để lấy Facebook profile picture qua Next.js API route
 * 
 * Benefits:
 * - Server-side caching giảm calls đến Facebook API
 * - Centralized error handling
 * - Có thể implement rate limiting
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
    queryKey: [FACEBOOK_PROFILE_PICTURE_KEY, psid],
    queryFn: () => {
      if (!psid || !accessToken) {
        return Promise.resolve(null)
      }
      return fetchProfilePictureFromServer(psid, accessToken)
    },
    enabled: !!psid && !!accessToken,
    staleTime: 1000 * 60 * 60, // 1 hour
    gcTime: 1000 * 60 * 60 * 24, // 24 hours (longer cache)
    retry: 1,
    // Don't refetch on window focus since data rarely changes
    refetchOnWindowFocus: false,
  })
}

