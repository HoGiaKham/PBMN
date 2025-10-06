import type { FacebookPagePost, FacebookResponse } from "@/features/facebook/types"
import type { ListFacebookPostsDto } from "@/features/marketing/facebook-asset/dto"
import { getPagePosts } from "@/features/marketing/facebook-asset/services/facebook-post.service"
import { FACEBOOK_POSTS_INFINITE_KEY } from "@/lib/constants"
import {
  useFacebookInfiniteQuery,
  createEmptyInfinite,
  createQueryKey,
  isPageIdReady,
} from "./infinite-query-utils"

export function useFacebookPostsInfiniteQuery(params: Partial<ListFacebookPostsDto>) {
  const emptyInfinite = createEmptyInfinite<
    FacebookResponse<FacebookPagePost>,
    string | undefined
  >()
  const queryKey = createQueryKey(FACEBOOK_POSTS_INFINITE_KEY, params)
  const isReady = isPageIdReady(params)

  return useFacebookInfiniteQuery<
    FacebookResponse<FacebookPagePost>,
    Partial<ListFacebookPostsDto>
  >({
    queryKey,
    queryFn: ({ after }) => getPagePosts({ ...(params as any), after }),
    isReady,
    params,
    emptyInfinite,
  })
}
