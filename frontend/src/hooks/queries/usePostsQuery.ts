import type { FacebookRequestDto } from "@/features/facebook/dto"
import type { FacebookPagePost, FacebookResponse } from "@/features/facebook/types"
import type { ListFacebookPostsDto } from "@/features/marketing/facebook-asset/dto"
import {
  getPagePosts,
  getPostDetail,
} from "@/features/marketing/facebook-asset/services/facebook-post.service"
import { FACEBOOK_POSTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useFacebookPostsQuery(
  params: Partial<ListFacebookPostsDto>,
): UseQueryResult<FacebookResponse<FacebookPagePost>, Error> {
  return useQuery<FacebookResponse<FacebookPagePost>, Error>({
    queryKey: [FACEBOOK_POSTS_KEY, params],
    queryFn: () => getPagePosts(params),
    enabled: !!params.pageId,
    ...queryClientParams,
  })
}

export function useFacebookPostDetailQuery(
  postId: string | null | undefined,
  params: Partial<FacebookRequestDto>,
) {
  return useQuery({
    queryKey: ["facebook-post-detail", postId, params],
    queryFn: () => {
      if (!postId) throw new Error("Missing postId")
      return getPostDetail(postId, params)
    },
    enabled: !!postId,
    ...queryClientParams,
  })
}
