import { GetFacebookConversationsSearchDto } from "@/features/facebook/dto/get-facebook-conversations.dto"
import { searchFacebookConversations } from "@/features/facebook/services/facebook-conversation-service"
import { FacebookConversation } from "@/features/facebook/types"
import { FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY, FACEBOOK_CONVERSATIONS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import {
  InfiniteData,
  useInfiniteQuery,
  useQuery,
  UseQueryResult,
  UseInfiniteQueryResult
} from "@tanstack/react-query"


export function useConversationQuery(
  params: GetFacebookConversationsSearchDto,
): UseQueryResult<PaginatedResult<FacebookConversation>, Error> {
  return useQuery<PaginatedResult<FacebookConversation>, Error>({
    queryKey: [FACEBOOK_CONVERSATIONS_KEY, params],
    queryFn: () => searchFacebookConversations(params),
    ...queryClientParams,
  })
}

export function useConversationInfiniteQuery(
  params: GetFacebookConversationsSearchDto,
): UseInfiniteQueryResult<InfiniteData<PaginatedResult<FacebookConversation>>, Error> {
  // Xác định query key dựa trên channelId hoặc channelIds
  const queryKey = params.channelIds?.length
    ? [FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY, params]
    : [FACEBOOK_CONVERSATIONS_KEY, params];

  return useInfiniteQuery<
    PaginatedResult<FacebookConversation>,
    Error,
    InfiniteData<PaginatedResult<FacebookConversation>>,
    any[],
    number
  >({
    queryKey,
    queryFn: ({ pageParam = 1 }) =>
      searchFacebookConversations({ ...params, page: Number(pageParam) }),

    getNextPageParam: (lastPage) => {
      const { total, page, limit } = lastPage
      const totalPages = Math.ceil(total / limit)
      return page < totalPages ? page + 1 : undefined
    },

    initialPageParam: 1,
    ...queryClientParams,
  })
}

// Alias cho backward compatibility (nếu còn được dùng ở đâu đó)
export const useGroupConversationInfiniteQuery = useConversationInfiniteQuery
