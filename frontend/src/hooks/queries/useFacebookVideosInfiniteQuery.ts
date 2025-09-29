import { FacebookRequestDto } from "@/features/facebook/dto"
import { FacebookVideo, FacebookResponse } from "@/features/facebook/types"
import { getVideos } from "@/features/marketing/facebook-asset/services/facebook-video.service"
import { FACEBOOK_VIDEOS_KEY } from "@/lib/constants"
import { getNextCursor, queryClientParams } from "@/lib/server"
import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query"
import { useMemo } from "react"

const EMPTY_INFINITE = {
  pages: [],
  pageParams: [],
}

export function useFacebookVideosInfiniteQuery(params: Partial<Omit<FacebookRequestDto, "after">>) {
  const queryClient = useQueryClient()
  const isReady = Boolean(params.accountId) // tuỳ theo bạn yêu cầu param nào bắt buộc
  const key = useMemo(() => [FACEBOOK_VIDEOS_KEY, params] as const, [params])

  const q = useInfiniteQuery<
    FacebookResponse<FacebookVideo>,
    Error,
    InfiniteData<FacebookResponse<FacebookVideo>, string | undefined>,
    typeof key,
    string | undefined
  >({
    ...queryClientParams,
    queryKey: key,
    enabled: isReady,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getVideos({ ...params, after: pageParam }),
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
