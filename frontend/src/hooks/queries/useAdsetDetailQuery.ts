import type { FacebookRequestDto } from "@/features/facebook/dto"
import type { FacebookAdset } from "@/features/facebook/types"
import { getAdsetDetail } from "@/features/marketing/facebook-adset/services/facebook-adset.service"
import { FACEBOOK_ADSET_DETAIL_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useAdsetDetailQuery(
  adsetId?: string,
  params?: FacebookRequestDto,
): UseQueryResult<FacebookAdset, Error> {
  return useQuery<FacebookAdset, Error>({
    queryKey: [FACEBOOK_ADSET_DETAIL_KEY, adsetId, params],
    queryFn: () => {
      if (!adsetId) {
        return Promise.reject(new Error("Missing adsetId"))
      }
      return getAdsetDetail(adsetId, params ?? {})
    },
    enabled: !!adsetId,
    ...queryClientParams,
  })
}
