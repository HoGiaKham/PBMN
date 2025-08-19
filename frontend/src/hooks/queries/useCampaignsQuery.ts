
import { FacebookResponse } from '@/features/facebook/types';
import { ListFacebookCampaignsDto } from '@/features/marketing/facebook-campaign/dto';
import { getCampaigns } from '@/features/marketing/facebook-campaign/services/facebook-campaign.service';
import { FacebookCampaign } from '@/features/marketing/facebook-campaign/types';
import { getNextCursor } from '@/lib/server';
import { CAMPAIGNS_QUERY_KEY } from '@/lib/constants';
import { InfiniteData, useInfiniteQuery, UseInfiniteQueryResult, useQuery, useQueryClient, UseQueryResult } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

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

const EMPTY_INFINITE: InfiniteData<FacebookResponse<FacebookCampaign>, string | undefined> = {
  pages: [],
  pageParams: [],
};

export function useCampaignsInfiniteQuery(
  params: Partial<Omit<ListFacebookCampaignsDto, 'after'>>,
  opts?: { hardResetWhenParamsMissing?: boolean }
): UseInfiniteQueryResult<
  InfiniteData<FacebookResponse<FacebookCampaign>, string | undefined>,
  Error
> {
  const queryClient = useQueryClient();

  const hasFields =
    typeof (params as any).fields === 'string'
      ? (params as any).fields.trim().length > 0
      : Array.isArray((params as any).fields)
        ? (params as any).fields.length > 0
        : false;

  const isReady = Boolean(params.accountId && params.internalAccountId && hasFields);
  const key = useMemo(() => [CAMPAIGNS_QUERY_KEY, params] as const, [params]);

  useEffect(() => {
    if (!isReady && opts?.hardResetWhenParamsMissing) {
      queryClient.removeQueries({ queryKey: key });
    }
  }, [isReady, opts?.hardResetWhenParamsMissing, key, queryClient]);

  return useInfiniteQuery<
    FacebookResponse<FacebookCampaign>, // TQueryFnData
    Error,                              // TError
    InfiniteData<FacebookResponse<FacebookCampaign>, string | undefined>, // TData
    typeof key,                         // TQueryKey
    string | undefined                  // TPageParam
  >({
    queryKey: key,
    enabled: isReady,
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getCampaigns({ ...params, after: pageParam }), // chỉ chạy khi enabled=true
    getNextPageParam: (lastPage) => getNextCursor(lastPage),
    placeholderData: !isReady ? EMPTY_INFINITE : undefined, // ❗️data rỗng ngay khi thiếu id
  });
}
