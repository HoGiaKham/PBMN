import { FacebookRequestDto } from '@/features/facebook/dto'
import { getFacebookPages } from '@/features/facebook/services/facebook-service'
import { FacebookPage, FacebookResponse } from '@/features/facebook/types'
import { FACEBOOK_POSTS_QUERY_KEY } from '@/lib/constants'
import { getNextCursor, queryClientParams } from '@/lib/server'
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useMemo } from 'react'

const EMPTY_INFINITE = {
  pages: [],
  pageParams: [],
}

export function useFacebookPagesInfiniteQuery(params: Partial<Omit<FacebookRequestDto, 'after'>>) {
  const queryClient = useQueryClient()
  const isReady = Boolean(params.accessToken)
  const key = useMemo(() => [FACEBOOK_POSTS_QUERY_KEY, params] as const, [params])

  const q = useInfiniteQuery<
    FacebookResponse<FacebookPage>,
    Error,
    InfiniteData<FacebookResponse<FacebookPage>, string | undefined>,
    typeof key,
    string | undefined
  >({
    ...queryClientParams,
    queryKey: key,
    enabled: isReady,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getFacebookPages({ ...params, after: pageParam }),
    getNextPageParam: (lastPage) => getNextCursor(lastPage),
    placeholderData: !isReady ? EMPTY_INFINITE : undefined,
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
