"use client"

import { FacebookRequestDto } from "@/features/facebook/dto"
import { FacebookAdImage, FacebookResponse } from "@/features/facebook/types"
import { getImages } from "@/features/marketing/facebook-asset/services/facebook-image.service"
import { FACEBOOK_IMAGES_KEY } from "@/lib/constants"
import { getNextCursor, queryClientParams } from "@/lib/server"
import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query"
import { useMemo } from "react"

const EMPTY_INFINITE = {
  pages: [],
  pageParams: [],
}

export function useFacebookImagesInfiniteQuery(params: Partial<Omit<FacebookRequestDto, "after">>) {
  const queryClient = useQueryClient()
  const isReady = Boolean(params.accountId)

  const key = useMemo(() => [FACEBOOK_IMAGES_KEY, params] as const, [params])

  const q = useInfiniteQuery<
    FacebookResponse<FacebookAdImage>,
    Error,
    InfiniteData<FacebookResponse<FacebookAdImage>, string | undefined>,
    typeof key,
    string | undefined
  >({
    ...queryClientParams,
    queryKey: key,
    enabled: isReady,
    initialPageParam: undefined,
    queryFn: ({ pageParam }) => getImages({ ...params, after: pageParam }),
    getNextPageParam: (lastPage) => getNextCursor(lastPage),
    placeholderData: !isReady ? EMPTY_INFINITE : undefined,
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
