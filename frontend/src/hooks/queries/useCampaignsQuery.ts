
import { FacebookResponse } from '@/features/facebook/types';
import { ListFacebookCampaignsDto } from '@/features/marketing/facebook-campaign/dto';
import { getCampaigns } from '@/features/marketing/facebook-campaign/facebook-campaign.service';
import { FacebookCampaign } from '@/features/marketing/facebook-campaign/types';
import { CAMPAIGNS_QUERY_KEY } from '@/lib/constants';
import { useQuery, UseQueryResult } from '@tanstack/react-query';

/**
 * Hook React Query: Lấy danh sách Facebook Campaigns
 * @param params - Tham số filter & paging (theo ListFacebookCampaignsDto)
 */
export function useCampaignsQuery(
  params: Partial<ListFacebookCampaignsDto>
): UseQueryResult<FacebookResponse<FacebookCampaign>, Error> {
  return useQuery<FacebookResponse<FacebookCampaign>, Error>({
    queryKey: [CAMPAIGNS_QUERY_KEY, params],
    queryFn: () => getCampaigns(params),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: Boolean(params.accountId && params.internalAccountId),
  });
}
