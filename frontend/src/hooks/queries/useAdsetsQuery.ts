import { FacebookResponse } from '@/features/facebook/types';
import { ListFacebookAdsetsDto } from '@/features/marketing/facebook-adset/dto';
import { getAdsets } from '@/features/marketing/facebook-adset/services/facebook-adset.service';
import { FacebookAdset } from '@/features/marketing/facebook-adset/types';
import { getNextCursor } from '@/lib/server';
import { ADSETS_QUERY_KEY } from '@/lib/constants';
import {
  InfiniteData,
  useInfiniteQuery,
  UseInfiniteQueryResult,
  useQuery,
  UseQueryResult,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

/**
 * Hook React Query: Lấy danh sách Facebook Adsets
 * @param params - Tham số filter & paging (theo ListFacebookAdsetsDto)
 */
export function useAdsetsQuery(
  params: Partial<ListFacebookAdsetsDto>
): UseQueryResult<FacebookResponse<FacebookAdset>, Error> {
  return useQuery<FacebookResponse<FacebookAdset>, Error>({
    queryKey: [ADSETS_QUERY_KEY, params],
    queryFn: () => getAdsets(params),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: Boolean(params.accountId && params.internalAccountId),
  });
}

const EMPTY_INFINITE: InfiniteData<FacebookResponse<FacebookAdset>, string | undefined> = {
  pages: [],
  pageParams: [],
};

export function useAdsetsInfiniteQuery(
  params: Partial<Omit<ListFacebookAdsetsDto, 'after'>>,
  opts?: { hardResetWhenParamsMissing?: boolean }
): UseInfiniteQueryResult<
  InfiniteData<FacebookResponse<FacebookAdset>, string | undefined>,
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
  const key = useMemo(() => [ADSETS_QUERY_KEY, params] as const, [params]);

  useEffect(() => {
    if (!isReady && opts?.hardResetWhenParamsMissing) {
      queryClient.removeQueries({ queryKey: key });
    }
  }, [isReady, opts?.hardResetWhenParamsMissing, key, queryClient]);

  return useInfiniteQuery<
    FacebookResponse<FacebookAdset>, // TQueryFnData
    Error,                           // TError
    InfiniteData<FacebookResponse<FacebookAdset>, string | undefined>, // TData
    typeof key,                      // TQueryKey
    string | undefined               // TPageParam
  >({
    queryKey: key,
    enabled: isReady,
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getAdsets({ ...params, after: pageParam }), // chỉ chạy khi enabled=true
    getNextPageParam: (lastPage) => getNextCursor(lastPage),
    placeholderData: !isReady ? EMPTY_INFINITE : undefined,
  });
}
