import type { FacebookRequestDto } from "@/features/facebook/dto"
import type { FacebookCampaign } from "@/features/facebook/types"
import { getCampaignDetail } from "@/features/marketing/facebook-campaign/services/facebook-campaign.service"
import { FACEBOOK_CAMPAIGN_DETAIL_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useCampaignDetailQuery(
  campaignId?: string,
  params?: FacebookRequestDto,
): UseQueryResult<FacebookCampaign, Error> {
  return useQuery<FacebookCampaign, Error>({
    queryKey: [FACEBOOK_CAMPAIGN_DETAIL_KEY, campaignId, params],
    queryFn: () => {
      if (!campaignId) {
        return Promise.reject(new Error("Missing campaignId"))
      }
      return getCampaignDetail(campaignId, params ?? {})
    },
    enabled: !!campaignId,
    ...queryClientParams,
  })
}
