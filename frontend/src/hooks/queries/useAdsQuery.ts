import { FacebookResponse } from '@/features/facebook/types';
import { ListFacebookAdsDto } from '@/features/marketing/facebook-ad/dto';
import { getAds } from '@/features/marketing/facebook-ad/services/facebook-ad.service';
import { FacebookAd } from '@/features/marketing/facebook-ad/types';
import { getNextCursor } from '@/lib/server';
import { ADS_QUERY_KEY } from '@/lib/constants';
import {
  InfiniteData,
  useInfiniteQuery,
  UseInfiniteQueryResult,
  useQuery,
  useQueryClient,
  UseQueryResult,
} from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

/**
 * Hook React Query: Lấy danh sách Facebook Ads
 * @param params - Tham số filter & paging (theo ListFacebookAdsDto)
 */
export function useAdsQuery(
  params: Partial<ListFacebookAdsDto>
): UseQueryResult<FacebookResponse<FacebookAd>, Error> {
  return useQuery<FacebookResponse<FacebookAd>, Error>({
    queryKey: [ADS_QUERY_KEY, params],
    queryFn: () => getAds(params),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: Boolean(params.accountId && params.internalAccountId),
  });
}

const EMPTY_INFINITE_ADS: InfiniteData<FacebookResponse<FacebookAd>, string | undefined> = {
  pages: [],
  pageParams: [],
};

export function useAdsInfiniteQuery(
  params: Partial<Omit<ListFacebookAdsDto, 'after'>>,
  opts?: { hardResetWhenParamsMissing?: boolean }
): UseInfiniteQueryResult<
  InfiniteData<FacebookResponse<FacebookAd>, string | undefined>,
  Error
> {
  const queryClient = useQueryClient();

  // fields có thể là string hoặc array (tùy bạn triển khai buildQueryParams)
  const hasFields =
    typeof (params as any).fields === 'string'
      ? (params as any).fields.trim().length > 0
      : Array.isArray((params as any).fields)
        ? (params as any).fields.length > 0
        : false;

  const isReady = Boolean(params.accountId && params.internalAccountId && hasFields);
  const key = useMemo(() => [ADS_QUERY_KEY, params] as const, [params]);

  useEffect(() => {
    if (!isReady && opts?.hardResetWhenParamsMissing) {
      queryClient.removeQueries({ queryKey: key });
    }
  }, [isReady, opts?.hardResetWhenParamsMissing, key, queryClient]);

  return useInfiniteQuery<
    FacebookResponse<FacebookAd>, // TQueryFnData
    Error,                        // TError
    InfiniteData<FacebookResponse<FacebookAd>, string | undefined>, // TData
    typeof key,                   // TQueryKey
    string | undefined            // TPageParam
  >({
    queryKey: key,
    enabled: isReady,
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getAds({ ...params, after: pageParam }), // chỉ chạy khi enabled=true
    getNextPageParam: (lastPage) => getNextCursor(lastPage),
    placeholderData: !isReady ? EMPTY_INFINITE_ADS : undefined,
  });
}
