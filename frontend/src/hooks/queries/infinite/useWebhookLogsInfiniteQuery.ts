"use client"

import { useInfiniteQuery, useQueryClient, InfiniteData } from "@tanstack/react-query"
import { useMemo } from "react"
import { GetWebhookLogsDto } from "@/features/webhook/dto/get-webhook-logs.dto"
import { WEBHOOK_LOGS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { WebhookLog } from "@/features/webhook/types/webhook-logs.type"
import { PaginatedResult } from "@/lib/shared/types"
import { getWebhookLogs } from "@/features/webhook/services/webhook.service"

const EMPTY_INFINITE: InfiniteData<PaginatedResult<WebhookLog>, number> = {
  pages: [],
  pageParams: [],
}

export function useWebhookLogsInfiniteQuery(params?: Omit<GetWebhookLogsDto, "page">) {
  const queryClient = useQueryClient()
  const key = useMemo(() => [WEBHOOK_LOGS_KEY, params] as const, [params])

  const q = useInfiniteQuery<
    PaginatedResult<WebhookLog>, // TQueryFnData
    Error, // TError
    InfiniteData<PaginatedResult<WebhookLog>, number>, // TData
    typeof key, // TQueryKey
    number // TPageParam
  >({
    ...queryClientParams,
    queryKey: key,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getWebhookLogs({ ...(params || {}), page: pageParam ?? 20, limit: params?.limit ?? 20 }),
    getNextPageParam: (lastPage) => {
      return lastPage.page < lastPage.total ? lastPage.page + 1 : undefined
    },
    placeholderData: EMPTY_INFINITE,
  })

  const reset = useMemo(() => {
    return async () => {
      await queryClient.cancelQueries({ queryKey: key, exact: true })
      queryClient.removeQueries({ queryKey: key, exact: true })
      return queryClient.refetchQueries({ queryKey: key, exact: true })
    }
  }, [queryClient, key])

  return { ...q, reset }
}
