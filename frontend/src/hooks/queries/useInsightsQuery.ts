import type { FacebookInsight, FacebookResponse } from "@/features/facebook/types"
import type { GetFacebookInsightsParams } from "@/features/marketing/facebook-insight/dto"
import { getFacebookInsights } from "@/features/marketing/facebook-insight/services/facebook-insight.service"
import { FACEBOOK_INSIGHT_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useFacebookInsightsQuery(
  params: GetFacebookInsightsParams,
): UseQueryResult<FacebookResponse<FacebookInsight>, Error> {
  return useQuery<FacebookResponse<FacebookInsight>, Error>({
    queryKey: [FACEBOOK_INSIGHT_KEY, params],
    queryFn: () => getFacebookInsights(params),
    enabled: Boolean(
      params?.internalAccountId &&
        params?.accountId &&
        params?.level &&
        params?.since &&
        params?.until,
    ),
    ...queryClientParams,
  })
}
