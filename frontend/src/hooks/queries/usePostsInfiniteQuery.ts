// hooks/queries/usePostsInfiniteQuery.ts
import type { FacebookPagePost, FacebookResponse } from "@/features/facebook/types"
import type { ListFacebookPostsDto } from "@/features/marketing/facebook-asset/dto"
import { getPagePosts } from "@/features/marketing/facebook-asset/services/facebook-post.service"
import { FACEBOOK_POSTS_INFINITE_KEY } from "@/lib/constants"
import { getNextCursor, queryClientParams } from "@/lib/server"
import { InfiniteData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"

const EMPTY_INFINITE: InfiniteData<FacebookResponse<FacebookPagePost>, string | undefined> = {
  pages: [],
  pageParams: [undefined],
}

export function useFacebookPostsInfiniteQuery(
  params: Partial<Omit<ListFacebookPostsDto, "after">>,
) {
  const queryClient = useQueryClient()

  // Điều kiện "sẵn sàng" gọi API (ví dụ cần pageId hoặc accessToken)
  const isReady = Boolean(params.pageId) // hoặc Boolean(params.accessToken)
  const key = useMemo(() => [FACEBOOK_POSTS_INFINITE_KEY, params] as const, [params])

  const q = useInfiniteQuery<
    FacebookResponse<FacebookPagePost>,
    Error,
    InfiniteData<FacebookResponse<FacebookPagePost>, string | undefined>,
    typeof key,
    string | undefined
  >({
    ...queryClientParams,
    queryKey: key,
    enabled: isReady,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getPagePosts({ ...(params as any), after: pageParam }),
    getNextPageParam: (lastPage) => getNextCursor(lastPage),
    placeholderData: !isReady ? (EMPTY_INFINITE as any) : undefined,
  })

  const reset = useMemo(() => {
    return async () => {
      await queryClient.cancelQueries({ queryKey: key, exact: true })
      queryClient.removeQueries({ queryKey: key, exact: true })
      return queryClient.refetchQueries({ queryKey: key, exact: true })
    }
  }, [queryClient, key])

  return { ...q, reset }
}
