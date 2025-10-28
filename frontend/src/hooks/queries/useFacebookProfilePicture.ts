import { useQuery } from "@tanstack/react-query"
import { getProfilePicture } from "@/features/facebook/services/facebook-attachments.service"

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
      return getProfilePicture(psid, accessToken)
    },
    enabled: !!psid && !!accessToken,
    staleTime: 1000 * 60 * 60 * 24, // Cache for 24 hours
    gcTime: 1000 * 60 * 60 * 24 * 7, // Keep in cache for 7 days
    retry: 1, // Only retry once on failure
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  })
}
