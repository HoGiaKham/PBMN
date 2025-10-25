import { useInfiniteQuery, UseInfiniteQueryResult, InfiniteData } from "@tanstack/react-query"
import { FacebookMessage } from "@/features/facebook/dto"
import { getFacebookMessagesPaginated } from "@/features/facebook/services/facebook-message-service"
import { queryClientParams } from "@/lib/server"

const FACEBOOK_MESSAGES_KEY = "facebook-messages"

interface MessagesResponse {
  messages: FacebookMessage[]
  hasMore: boolean
}

/**
 * Hook để lấy messages với infinite scroll
 * Load 50 messages gần nhất lần đầu, scroll lên sẽ load thêm 50 messages cũ hơn
 * Sử dụng sentAt timestamp làm cursor để đảm bảo đúng thứ tự thời gian thực tế
 */
export function useMessagesInfiniteQuery(
  conversationId: number | undefined,
  limit: number = 50,
): UseInfiniteQueryResult<InfiniteData<MessagesResponse>, Error> {
  return useInfiniteQuery<
    MessagesResponse,
    Error,
    InfiniteData<MessagesResponse>,
    [string, number | undefined, number],
    Date | undefined
  >({
    queryKey: [FACEBOOK_MESSAGES_KEY, conversationId, limit],
    queryFn: async ({ pageParam }) => {
      if (!conversationId) {
        return { messages: [], hasMore: false }
      }
      return await getFacebookMessagesPaginated(conversationId, limit, pageParam)
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || lastPage.messages.length === 0) {
        return undefined
      }
      // Cursor là sentAt của message đầu tiên (cũ nhất) trong page hiện tại
      // Để lấy messages cũ hơn trong lần load tiếp (sentAt < cursor)
      return new Date(lastPage.messages[0].sentAt)
    },
    initialPageParam: undefined,
    enabled: !!conversationId,
    refetchOnWindowFocus: false, // Không refetch khi focus window
    refetchOnMount: false, // Không refetch khi mount lại
    staleTime: 30000, // Cache 30 giây
    ...queryClientParams,
  })
}

