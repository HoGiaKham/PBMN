import {
  GetFacebookConversationsByGroupIdsDto,
  GetFacebookConversationsDto,
} from "@/features/facebook/dto/get-facebook-conversations.dto"
import {
  getFacebookConversations,
  getFacebookConversationsByGroupIds,
} from "@/features/facebook/services/facebook-conversation-service"
import { FacebookConversation } from "@/features/facebook/types"
import { FACEBOOK_CONVERSATIONS_KEY, FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import {
  useInfiniteQuery,
  useQuery,
  UseQueryResult,
  UseInfiniteQueryResult,
  InfiniteData,
} from "@tanstack/react-query"

export function useConversationQuery(
  params: GetFacebookConversationsDto,
): UseQueryResult<PaginatedResult<FacebookConversation>, Error> {
  return useQuery<PaginatedResult<FacebookConversation>, Error>({
    queryKey: [FACEBOOK_CONVERSATIONS_KEY, params],
    queryFn: () => getFacebookConversations(params),
    ...queryClientParams,
  })
}

export function useConversationInfiniteQuery(
  params: GetFacebookConversationsDto,
): UseInfiniteQueryResult<InfiniteData<PaginatedResult<FacebookConversation>>, Error> {
  return useInfiniteQuery<
    PaginatedResult<FacebookConversation>,
    Error,
    InfiniteData<PaginatedResult<FacebookConversation>>,
    [string, GetFacebookConversationsDto],
    number
  >({
    queryKey: [FACEBOOK_CONVERSATIONS_KEY, params],
    queryFn: ({ pageParam = 1 }) =>
      getFacebookConversations({ ...params, page: Number(pageParam) }),

    getNextPageParam: (lastPage) => {
      const { total, page, limit } = lastPage
      const totalPages = Math.ceil(total / limit)
      return page < totalPages ? page + 1 : undefined
    },

    initialPageParam: 1,
  })
}

export function useGroupConversationQuery(
  params: GetFacebookConversationsByGroupIdsDto,
): UseQueryResult<PaginatedResult<FacebookConversation>, Error> {
  return useQuery<PaginatedResult<FacebookConversation>, Error>({
    queryKey: [FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY, params],
    queryFn: () => getFacebookConversationsByGroupIds(params),
    ...queryClientParams,
  })
}

export function useGroupConversationInfiniteQuery(
  params: GetFacebookConversationsByGroupIdsDto,
): UseInfiniteQueryResult<InfiniteData<PaginatedResult<FacebookConversation>>, Error> {
  return useInfiniteQuery<
    PaginatedResult<FacebookConversation>,
    Error,
    InfiniteData<PaginatedResult<FacebookConversation>>,
    [string, typeof params],
    number
  >({
    queryKey: [FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY, params],
    queryFn: ({ pageParam = 1 }) =>
      getFacebookConversationsByGroupIds({ ...params, page: pageParam }),

    getNextPageParam: (lastPage) => {
      const { total, page, limit } = lastPage
      const totalPages = Math.ceil(total / limit)
      return page < totalPages ? page + 1 : undefined
    },
    initialPageParam: 1,
    ...queryClientParams,
  })
}
