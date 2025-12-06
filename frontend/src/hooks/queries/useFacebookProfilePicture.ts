import { useQuery, UseQueryResult } from "@tanstack/react-query"
import { FACEBOOK_GRAPH_API_URL } from "@/lib/constants/facebook"

interface FacebookProfilePictureResponse {
	profile_pic: string
}

/**
 * Hook để fetch Facebook profile picture URL trực tiếp từ Facebook Graph API
 * React Query sẽ tự động cache và retry khi fail
 *
 * @param psid - Page-Scoped ID của user
 * @param accessToken - Page Access Token để gọi Facebook API
 * @param enabled - Có nên fetch hay không (default: true)
 * @returns React Query result với profile picture URL
 *
 * @example
 * ```tsx
 * const { data: profilePicUrl, isLoading } = useFacebookProfilePicture(psid, accessToken, { enabled: hasBeenVisible })
 * <img src={profilePicUrl || '/images/avatar-placeholder.png'} alt="Profile" />
 * ```
 */
export function useFacebookProfilePicture(
	psid: string | undefined,
	accessToken: string | undefined,
	options?: {
		enabled?: boolean
		width?: number
		height?: number
	},
): UseQueryResult<string | null, Error> {
	return useQuery<string | null, Error>({
		queryKey: ["facebook-profile-picture", psid, accessToken],
		queryFn: async () => {
			if (!psid || !accessToken) {
				return null
			}

			try {
				const url = `https://graph.facebook.com/v24.0/${psid}?fields=profile_pic&access_token=${accessToken}`
				const response = await fetch(url)

				if (!response.ok) {
					throw new Error(`HTTP ${response.status}: ${response.statusText}`)
				}

				const data: FacebookProfilePictureResponse = await response.json()
				return data.profile_pic || null
			} catch (error: any) {
				console.error("[useFacebookProfilePicture] Failed to fetch profile picture:", error.message)
				throw error
			}
		},
		enabled: options?.enabled !== false && !!psid && !!accessToken,
		staleTime: 1000 * 60 * 60 * 24, // Cache 24 hours
		retry: 10, // Retry 10 lần khi fail
		retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
		refetchOnWindowFocus: false,
	})
}

