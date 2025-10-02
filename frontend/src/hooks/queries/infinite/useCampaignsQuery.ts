import { FacebookCampaign, FacebookResponse } from "@/features/facebook/types"
import { ListFacebookCampaignsDto } from "@/features/marketing/facebook-campaign/dto"
import {
  CampaignChildrenResult,
  GetCampaignChildrenParams,
} from "@/features/marketing/facebook-campaign/dto/get-campaign-children.dto"
import {
  getCampaignChildren,
  getCampaigns,
} from "@/features/marketing/facebook-campaign/services/facebook-campaign.service"
import { FACEBOOK_CAMPAIGN_CHILDREN_KEY, FACEBOOK_CAMPAIGNS_KEY } from "@/lib/constants"
import { getNextCursor, queryClientParams } from "@/lib/server"
import { validateParams } from "@/lib/server/validateParams"
import {
  InfiniteData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  UseQueryResult,
} from "@tanstack/react-query"
import { useEffect, useMemo } from "react"

const EMPTY_INFINITE: InfiniteData<FacebookResponse<FacebookCampaign>, string | undefined> = {
  pages: [],
  pageParams: [],
}

export function useCampaignsInfiniteQuery(
  params: Partial<Omit<ListFacebookCampaignsDto, "after">>,
  opts?: { hardResetWhenParamsMissing?: boolean },
) {
  const queryClient = useQueryClient()
  const hasFields = validateParams(params)
  const isReady = Boolean(params.accountId && params.internalAccountId && hasFields)
  const key = useMemo(() => [FACEBOOK_CAMPAIGNS_KEY, params] as const, [params])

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
    ...queryClientParams,
    queryKey: key,
    enabled: isReady,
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

export function useCampaignChildrenQuery(
  params: GetCampaignChildrenParams,
): UseQueryResult<CampaignChildrenResult, Error> {
  const { campaignId, internalAccountId, internalChannelId, adsetFields, adFields } = params

  return useQuery<CampaignChildrenResult, Error>({
    queryKey: [
      FACEBOOK_CAMPAIGN_CHILDREN_KEY,
      campaignId,
      internalAccountId,
      internalChannelId,
      adsetFields,
      adFields,
    ],
    queryFn: () => getCampaignChildren(params),
    enabled: Boolean(campaignId && internalAccountId && internalChannelId),
    staleTime: 30_000,
    ...queryClientParams,
  })
}
