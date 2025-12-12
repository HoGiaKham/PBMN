import type { FacebookCampaign, FacebookResponse } from "@/features/facebook/types"
import type { ListFacebookCampaignsDto } from "@/features/marketing/facebook-campaign/dto"
import type {
  CampaignChildrenResult,
  GetCampaignChildrenParams,
} from "@/features/marketing/facebook-campaign/dto/get-campaign-children.dto"
import {
  getCampaignChildren,
  getCampaigns,
} from "@/features/marketing/facebook-campaign/services/facebook-campaign.service"
import { FACEBOOK_CAMPAIGN_CHILDREN_KEY, FACEBOOK_CAMPAIGNS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { validateParams } from "@/lib/server/validateParams"
import { useQuery } from "@tanstack/react-query"
import type { UseQueryResult } from "@tanstack/react-query"
import {
  useFacebookInfiniteQuery,
  createEmptyInfinite,
  createQueryKey,
} from "./infinite-query-utils"

export function useCampaignsInfiniteQuery(
  params: Partial<ListFacebookCampaignsDto>,
  opts?: { hardResetWhenParamsMissing?: boolean },
) {
  const emptyInfinite = createEmptyInfinite<
    FacebookResponse<FacebookCampaign>,
    string | undefined
  >()
  const queryKey = createQueryKey(FACEBOOK_CAMPAIGNS_KEY, params)
  const hasFields = validateParams(params)
  const isReady = Boolean(params.accountId && params.internalAccountId && hasFields)

  return useFacebookInfiniteQuery<
    FacebookResponse<FacebookCampaign>,
    Partial<ListFacebookCampaignsDto>
  >({
    queryKey,
    queryFn: ({ after }) => getCampaigns({ ...params, after }),
    isReady,
    params,
    emptyInfinite,
    options: opts,
  })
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
