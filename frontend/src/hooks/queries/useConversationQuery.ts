import type { GetConversationsSearchDto } from "@/features/conversation/dtos"
import { searchConversations } from "@/features/conversation/services"
import type { FacebookConversation } from "@/features/conversation/types"
import { FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY, FACEBOOK_CONVERSATIONS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import {
  type InfiniteData,
  useInfiniteQuery,
  useQuery,
  type UseQueryResult,
  type UseInfiniteQueryResult,
} from "@tanstack/react-query"

export function useConversationQuery(
  params: GetConversationsSearchDto,
): UseQueryResult<PaginatedResult<FacebookConversation>, Error> {
  return useQuery<PaginatedResult<FacebookConversation>, Error>({
    queryKey: [FACEBOOK_CONVERSATIONS_KEY, params],
    queryFn: () => searchConversations(params),
    ...queryClientParams,
  })
}

export function useConversationInfiniteQuery(
  params: GetConversationsSearchDto,
): UseInfiniteQueryResult<InfiniteData<PaginatedResult<FacebookConversation>>, Error> {
  // Xác định query key dựa trên scope (channel / group)
  const queryKey =
    params.type === "group"
      ? [FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY, params.id, params]
      : [FACEBOOK_CONVERSATIONS_KEY, params.id, params]

  return useInfiniteQuery<
    PaginatedResult<FacebookConversation>,
    Error,
    InfiniteData<PaginatedResult<FacebookConversation>>,
    any[],
    number
  >({
    queryKey,
    queryFn: ({ pageParam = 1 }) => searchConversations({ ...params, page: Number(pageParam) }),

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
