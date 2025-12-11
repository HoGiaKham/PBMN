import { FACEBOOK_GRAPH_API_URL } from "@/lib/constants/facebook"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

interface FacebookProfilePictureResponse {
  profile_pic?: string
  error?: {
    message: string
    type: string
    code: number
    fbtrace_id?: string
  }
}

export interface FacebookProfilePictureResult {
  url: string | null
  isBlocked: boolean // true nếu user đã block page hoặc page block user
}

/**
 * Hook để fetch Facebook profile picture URL trực tiếp từ Facebook Graph API
 * React Query sẽ tự động cache và retry khi fail
 *
 * @param psid - Page-Scoped ID của user
 * @param accessToken - Page Access Token để gọi Facebook API
 * @param enabled - Có nên fetch hay không (default: true)
 * @returns React Query result với object chứa profile picture URL và flag isBlocked
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useFacebookProfilePicture(psid, accessToken, { enabled: hasBeenVisible })
 * {data?.isBlocked ? (
 *   <IconBanned />
 * ) : (
 *   <img src={data?.url || '/images/avatar-placeholder.png'} alt="Profile" />
 * )}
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
): UseQueryResult<FacebookProfilePictureResult | null, Error> {
  return useQuery<FacebookProfilePictureResult | null, Error>({
    queryKey: ["facebook-profile-picture", psid, accessToken],
    queryFn: async () => {
      if (!psid || !accessToken) {
        return null
      }

      try {
        const url = `${FACEBOOK_GRAPH_API_URL}/${psid}?fields=profile_pic&access_token=${accessToken}`
        const response = await fetch(url)

        const data: FacebookProfilePictureResponse = await response.json()

        // Check nếu có error từ Facebook API
        if (data.error) {
          // Error code 100: No matching user found (user đã chặn page hoặc page block user)
          if (data.error.code === 100 || data.error.message?.includes("No matching user found")) {
            // Trả về object với flag isBlocked = true
            return {
              url: null,
              isBlocked: true,
            }
          }
          // Các error khác vẫn throw để retry
          throw new Error(`Facebook API Error (${data.error.code}): ${data.error.message}`)
        }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        // Trả về object với URL và flag isBlocked = false
        return {
          url: data.profile_pic || null,
          isBlocked: false,
        }
      } catch (error: any) {
        // Nếu là error về user not found, trả về object với flag isBlocked = true
        if (
          error.message?.includes("No matching user found") ||
          error.message?.includes("code 100")
        ) {
          return {
            url: null,
            isBlocked: true,
          }
        }
        throw error
      }
    },
    throwOnError: false,
    enabled: options?.enabled !== false && !!psid && !!accessToken,
    staleTime: 1000 * 60 * 60 * 24, // Cache 24 hours
    retry: (failureCount, error) => {
      // Không retry nếu là lỗi user not found (code 100) - đây là lỗi permanent
      if (
        error?.message?.includes("No matching user found") ||
        error?.message?.includes("code 100")
      ) {
        return false
      }
      // Retry tối đa 3 lần cho các lỗi khác
      return failureCount < 10
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
    refetchOnWindowFocus: false,
  })
}
