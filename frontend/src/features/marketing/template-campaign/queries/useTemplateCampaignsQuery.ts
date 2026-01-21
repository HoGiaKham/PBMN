import type { FilterTemplateCampaignDto } from "@/features/marketing/template-campaign/dto"
import { getTemplateCampaigns } from "@/features/marketing/template-campaign/services/template-campaign.service"
import type { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { TEMPLATE_CAMPAIGN_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

/**
 * Hook lấy danh sách template campaign (có phân trang & filter).
 *
 * @example
 * const { data, isLoading } = useTemplateCampaignsQuery({ page: 1, limit: 20 });
 */
export function useTemplateCampaignsQuery(
  params: FilterTemplateCampaignDto,
): UseQueryResult<PaginatedResult<TemplateCampaign>, Error> {
  return useQuery({
    queryKey: [TEMPLATE_CAMPAIGN_KEY, params],
    queryFn: () => getTemplateCampaigns(params),
    ...queryClientParams,
  })
}
