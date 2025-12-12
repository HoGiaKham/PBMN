import type { FacebookAdset, FacebookResponse } from "@/features/facebook/types"
import type { ListFacebookAdsetsDto } from "@/features/marketing/facebook-adset/dto"
import { getAdsets } from "@/features/marketing/facebook-adset/services/facebook-adset.service"
import { FACEBOOK_ADSETS_KEY } from "@/lib/constants"
import {
  useFacebookInfiniteQuery,
  createEmptyInfinite,
  createQueryKey,
  isFacebookParamsReady,
} from "./infinite-query-utils"

export function useAdsetsInfiniteQuery(
  params: Partial<ListFacebookAdsetsDto>,
  opts?: { hardResetWhenParamsMissing?: boolean },
) {
  const emptyInfinite = createEmptyInfinite<FacebookResponse<FacebookAdset>, string | undefined>()
  const queryKey = createQueryKey(FACEBOOK_ADSETS_KEY, params)
  const isReady = isFacebookParamsReady(params)

  return useFacebookInfiniteQuery<FacebookResponse<FacebookAdset>, Partial<ListFacebookAdsetsDto>>({
    queryKey,
    queryFn: ({ after }) => getAdsets({ ...params, after }),
    isReady,
    params,
    emptyInfinite,
    options: opts,
  })
}
