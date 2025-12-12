import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query"
import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query"
import { useEffect, useMemo } from "react"
import { getNextCursor, queryClientParams } from "@/lib/server"

// Type riêng cho Facebook infinite queries (chỉ dùng string cursor)
export type FacebookInfiniteQueryConfig<TData, TParams> = {
  queryKey: readonly unknown[]
  queryFn: (params: TParams & { after?: string }) => Promise<TData>
  isReady: boolean
  params: TParams
  emptyInfinite: InfiniteData<TData, string | undefined>
  options?: {
    hardResetWhenParamsMissing?: boolean
    // Disable cache: staleTime = 0, gcTime = 0
    disableCache?: boolean
  }
}

// Hàm tạo empty infinite data
export function createEmptyInfinite<TData, TPageParam = string | undefined>(
  pageParams?: TPageParam[],
): InfiniteData<TData, TPageParam> {
  return {
    pages: [],
    pageParams: pageParams || [],
  }
}

// Hàm tạo reset function (không sử dụng useMemo)
export function createResetFunction(queryClient: any, key: readonly unknown[]) {
  return async () => {
    await queryClient.cancelQueries({ queryKey: key, exact: true })
    queryClient.removeQueries({ queryKey: key, exact: true })
    return queryClient.refetchQueries({ queryKey: key, exact: true })
  }
}

// Hook tiện ích chính cho Facebook-style infinite queries (với cursor pagination)
export function useFacebookInfiniteQuery<TData, TParams>(
  config: FacebookInfiniteQueryConfig<TData, TParams>,
): UseInfiniteQueryResult<InfiniteData<TData, string | undefined>, Error> & {
  reset: () => Promise<void>
} {
  const { queryKey, queryFn, isReady, params, emptyInfinite, options } = config
  const queryClient = useQueryClient()

  // Effect để cleanup khi params thay đổi
  useEffect(() => {
    if (!isReady && options?.hardResetWhenParamsMissing) {
      queryClient.removeQueries({ queryKey })
    }
  }, [isReady, options?.hardResetWhenParamsMissing, queryKey, queryClient])

  // useInfiniteQuery
  const query = useInfiniteQuery<
    TData,
    Error,
    InfiniteData<TData, string | undefined>,
    typeof queryKey,
    string | undefined
  >({
    ...queryClientParams,
    queryKey,
    enabled: isReady,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => queryFn({ ...params, after: pageParam }),
    getNextPageParam: (lastPage: any) => {
      // Logic cho cursor-based pagination (Facebook API)
      return getNextCursor(lastPage)
    },
    placeholderData: !isReady ? (emptyInfinite as any) : undefined,
    // Disable cache nếu được yêu cầu
    ...(options?.disableCache
      ? {
          staleTime: 0, // Data luôn stale, luôn refetch
          gcTime: 0, // Không giữ data trong cache sau khi unmount
        }
      : {}),
  })

  // Reset function với useMemo
  const reset = useMemo(() => {
    return createResetFunction(queryClient, queryKey)
  }, [queryClient, queryKey])

  return { ...query, reset }
}

// Utility để tạo query key từ params
export function createQueryKey(baseKey: string, params: any) {
  return [baseKey, params] as const
}

// Utility để kiểm tra fields có hợp lệ không
export function validateFields(fields: any): boolean {
  if (typeof fields === "string") {
    return fields.trim().length > 0
  }
  if (Array.isArray(fields)) {
    return fields.length > 0
  }
  return false
}

// Utility để kiểm tra Facebook params cần thiết
export function isFacebookParamsReady(params: any): boolean {
  return Boolean(params.accountId && params.internalAccountId && validateFields(params.fields))
}

// Utility để kiểm tra access token ready
export function isAccessTokenReady(params: any): boolean {
  return Boolean(params.accessToken)
}

// Utility để kiểm tra page ID ready
export function isPageIdReady(params: any): boolean {
  return Boolean(params.pageId)
}
