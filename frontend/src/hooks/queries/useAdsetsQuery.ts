import { FacebookAdset, FacebookResponse } from "@/features/facebook/types"
import { ListFacebookAdsetsDto } from "@/features/marketing/facebook-adset/dto"
import { getAdsets } from "@/features/marketing/facebook-adset/services/facebook-adset.service"
import { FACEBOOK_ADSETS_KEY } from "@/lib/constants"
import { getNextCursor, queryClientParams } from "@/lib/server"
import {
  InfiniteData,
  useInfiniteQuery,
  UseInfiniteQueryResult,
  useQueryClient,
} from "@tanstack/react-query"
import { useEffect, useMemo } from "react"

const EMPTY_INFINITE: InfiniteData<FacebookResponse<FacebookAdset>, string | undefined> = {
  pages: [],
  pageParams: [],
}

export function useAdsetsInfiniteQuery(
  params: Partial<Omit<ListFacebookAdsetsDto, "after">>,
  opts?: { hardResetWhenParamsMissing?: boolean },
): UseInfiniteQueryResult<
  InfiniteData<FacebookResponse<FacebookAdset>, string | undefined>,
  Error
> & { reset: () => Promise<void> } {
  const queryClient = useQueryClient()

  const hasFields =
    typeof (params as any).fields === "string"
      ? (params as any).fields.trim().length > 0
      : Array.isArray((params as any).fields)
        ? (params as any).fields.length > 0
        : false

  const isReady = Boolean(params.accountId && params.internalAccountId && hasFields)
  const key = useMemo(() => [FACEBOOK_ADSETS_KEY, params] as const, [params])

  useEffect(() => {
    if (!isReady && opts?.hardResetWhenParamsMissing) {
      queryClient.removeQueries({ queryKey: key })
    }
  }, [isReady, opts?.hardResetWhenParamsMissing, key, queryClient])

  const q = useInfiniteQuery<
    FacebookResponse<FacebookAdset>, // TQueryFnData
    Error, // TError
    InfiniteData<FacebookResponse<FacebookAdset>, string | undefined>, // TData
    typeof key, // TQueryKey
    string | undefined // TPageParam
  >({
    queryKey: key,
    enabled: isReady,
    ...queryClientParams,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getAdsets({ ...params, after: pageParam }), // chỉ chạy khi enabled=true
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
