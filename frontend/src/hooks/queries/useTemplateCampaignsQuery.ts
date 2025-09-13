import { FilterTemplateCampaignDto } from "@/features/marketing/template-campaign/dto"
import { getTemplateCampaigns } from "@/features/marketing/template-campaign/services/template-campaign.service"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { TEMPLATE_CAMPAIGN_KEY } from "@/lib/constants"
import { PaginatedResult } from "@/lib/shared/types"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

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
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
  })
}
