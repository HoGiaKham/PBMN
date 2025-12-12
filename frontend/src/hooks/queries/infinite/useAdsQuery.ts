import type { FacebookAd, FacebookResponse } from "@/features/facebook/types"
import type { ListFacebookAdsDto } from "@/features/marketing/facebook-ad/dto"
import { getAds } from "@/features/marketing/facebook-ad/services/facebook-ad.service"
import { FACEBOOK_ADS_KEY } from "@/lib/constants"
import {
  useFacebookInfiniteQuery,
  createEmptyInfinite,
  createQueryKey,
  isFacebookParamsReady,
} from "./infinite-query-utils"

export function useAdsInfiniteQuery(
  params: Partial<ListFacebookAdsDto>,
  opts?: { hardResetWhenParamsMissing?: boolean },
) {
  const emptyInfinite = createEmptyInfinite<FacebookResponse<FacebookAd>, string | undefined>()
  const queryKey = createQueryKey(FACEBOOK_ADS_KEY, params)
  const isReady = isFacebookParamsReady(params)

  return useFacebookInfiniteQuery<FacebookResponse<FacebookAd>, Partial<ListFacebookAdsDto>>({
    queryKey,
    queryFn: ({ after }) => getAds({ ...params, after }),
    isReady,
    params,
    emptyInfinite,
    options: opts,
  })
}
