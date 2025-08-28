import { FacebookPagePost, FacebookResponse } from "@/features/facebook/types"
import { ListFacebookPostsDto } from "@/features/marketing/facebook-asset/dto"
import { getPagePosts } from "@/features/marketing/facebook-asset/services/facebook-post.service"
import { FACEBOOK_POSTS_QUERY_KEY } from "@/lib/constants"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

export function useFacebookPostsQuery(
  params: Partial<ListFacebookPostsDto>,
): UseQueryResult<FacebookResponse<FacebookPagePost>, Error> {
  return useQuery<FacebookResponse<FacebookPagePost>, Error>({
    queryKey: [FACEBOOK_POSTS_QUERY_KEY, params],
    queryFn: () => getPagePosts(params),
    staleTime: 1000 * 60 * 5, // cache 5 phút
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: !!params.pageId,
  })
}
