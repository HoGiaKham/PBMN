import { FacebookRequestDto } from "@/features/facebook/dto"
import { getFacebookAdAccounts } from "@/features/facebook/services/facebook-service"
import { FacebookResponse, FacebookAdAccountWithStatus } from "@/features/facebook/types"
import { FACEBOOK_AD_ACCOUNT_KEY } from "@/lib/constants"
import { getNextCursor, queryClientParams } from "@/lib/server"
import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query"
import { useMemo } from "react"

const EMPTY_INFINITE = {
  pages: [],
  pageParams: [],
}

export function useFacebookAdAccountsInfiniteQuery(
  params: Partial<Omit<FacebookRequestDto, "after">>,
) {
  const queryClient = useQueryClient()
  const isReady = Boolean(params.accessToken)
  const key = useMemo(() => [FACEBOOK_AD_ACCOUNT_KEY, params] as const, [params])

  const q = useInfiniteQuery<
    FacebookResponse<FacebookAdAccountWithStatus>,
    Error,
    InfiniteData<FacebookResponse<FacebookAdAccountWithStatus>, string | undefined>,
    typeof key,
    string | undefined
  >({
    ...queryClientParams,
    queryKey: key,
    enabled: isReady,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getFacebookAdAccounts({ ...params, after: pageParam }),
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
