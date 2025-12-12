import type { FacebookRequestDto } from "@/features/facebook/dto"
import { getFacebookPages } from "@/features/facebook/services/facebook-service"
import type { FacebookPage, FacebookResponse } from "@/features/facebook/types"
import { FACEBOOK_PAGES_KEY } from "@/lib/constants"
import {
  createEmptyInfinite,
  createQueryKey,
  isAccessTokenReady,
  useFacebookInfiniteQuery,
} from "./infinite-query-utils"

export function useFacebookPagesInfiniteQuery(params: Partial<FacebookRequestDto>) {
  const emptyInfinite = createEmptyInfinite<FacebookResponse<FacebookPage>, string | undefined>()
  const queryKey = createQueryKey(FACEBOOK_PAGES_KEY, params)
  const isReady = isAccessTokenReady(params)

  return useFacebookInfiniteQuery<FacebookResponse<FacebookPage>, Partial<FacebookRequestDto>>({
    queryKey,
    queryFn: ({ after }) => getFacebookPages({ ...params, after }),
    isReady,
    params,
    emptyInfinite,
    options: {
      disableCache: true, // Disable cache hoàn toàn - luôn fetch data mới từ API
    },
  })
}
