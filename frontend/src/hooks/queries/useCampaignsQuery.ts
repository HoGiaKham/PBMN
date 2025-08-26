import { FacebookCampaign, FacebookResponse } from '@/features/facebook/types'
import { ListFacebookCampaignsDto } from '@/features/marketing/facebook-campaign/dto'
import { getCampaigns } from '@/features/marketing/facebook-campaign/services/facebook-campaign.service'
import { CAMPAIGNS_QUERY_KEY } from '@/lib/constants'
import { getNextCursor } from '@/lib/server'
import {
  InfiniteData,
  useInfiniteQuery,
  UseInfiniteQueryResult,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'

const EMPTY_INFINITE: InfiniteData<FacebookResponse<FacebookCampaign>, string | undefined> = {
  pages: [],
  pageParams: [],
}

export function useCampaignsInfiniteQuery(
  params: Partial<Omit<ListFacebookCampaignsDto, 'after'>>,
  opts?: { hardResetWhenParamsMissing?: boolean },
): UseInfiniteQueryResult<
  InfiniteData<FacebookResponse<FacebookCampaign>, string | undefined>,
  Error
> & { reset: () => Promise<void> } {
  const queryClient = useQueryClient()

  const hasFields =
    typeof (params as any).fields === 'string'
      ? (params as any).fields.trim().length > 0
      : Array.isArray((params as any).fields)
        ? (params as any).fields.length > 0
        : false

  const isReady = Boolean(params.accountId && params.internalAccountId && hasFields)
  const key = useMemo(() => [CAMPAIGNS_QUERY_KEY, params] as const, [params])

  useEffect(() => {
    if (!isReady && opts?.hardResetWhenParamsMissing) {
      queryClient.removeQueries({ queryKey: key })
    }
  }, [isReady, opts?.hardResetWhenParamsMissing, key, queryClient])

  const q = useInfiniteQuery<
    FacebookResponse<FacebookCampaign>,
    Error,
    InfiniteData<FacebookResponse<FacebookCampaign>, string | undefined>,
    typeof key,
    string | undefined
  >({
    queryKey: key,
    enabled: isReady,
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getCampaigns({ ...params, after: pageParam }),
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
