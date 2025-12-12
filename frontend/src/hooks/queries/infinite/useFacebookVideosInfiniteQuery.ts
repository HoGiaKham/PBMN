import type { FacebookRequestDto } from "@/features/facebook/dto"
import type { FacebookResponse, FacebookVideo } from "@/features/facebook/types"
import { getVideos } from "@/features/marketing/facebook-asset/services/facebook-video.service"
import { FACEBOOK_VIDEOS_KEY } from "@/lib/constants"
import {
  useFacebookInfiniteQuery,
  createEmptyInfinite,
  createQueryKey,
} from "./infinite-query-utils"

export function useFacebookVideosInfiniteQuery(params: Partial<FacebookRequestDto>) {
  const emptyInfinite = createEmptyInfinite<FacebookResponse<FacebookVideo>, string | undefined>()
  const queryKey = createQueryKey(FACEBOOK_VIDEOS_KEY, params)
  const isReady = Boolean(params.accountId)

  return useFacebookInfiniteQuery<FacebookResponse<FacebookVideo>, Partial<FacebookRequestDto>>({
    queryKey,
    queryFn: ({ after }) => getVideos({ ...params, after }),
    isReady,
    params,
    emptyInfinite,
  })
}
