import type { FacebookRequestDto } from "@/features/facebook/dto"
import { getFacebookAdAccounts } from "@/features/facebook/services/facebook-service"
import type { FacebookResponse, FacebookAdAccountWithStatus } from "@/features/facebook/types"
import { FACEBOOK_AD_ACCOUNT_KEY } from "@/lib/constants"
import {
  useFacebookInfiniteQuery,
  createEmptyInfinite,
  createQueryKey,
  isAccessTokenReady,
} from "./infinite-query-utils"

export function useFacebookAdAccountsInfiniteQuery(params: Partial<FacebookRequestDto>) {
  const emptyInfinite = createEmptyInfinite<
    FacebookResponse<FacebookAdAccountWithStatus>,
    string | undefined
  >()
  const queryKey = createQueryKey(FACEBOOK_AD_ACCOUNT_KEY, params)
  const isReady = isAccessTokenReady(params)

  return useFacebookInfiniteQuery<
    FacebookResponse<FacebookAdAccountWithStatus>,
    Partial<FacebookRequestDto>
  >({
    queryKey,
    queryFn: ({ after }) => getFacebookAdAccounts({ ...params, after }),
    isReady,
    params,
    emptyInfinite,
    options: {
      disableCache: true, // Disable cache hoàn toàn - luôn fetch data mới từ API
    },
  })
}
