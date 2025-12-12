"use client"

import type { FacebookRequestDto } from "@/features/facebook/dto"
import type { FacebookAdImage, FacebookResponse } from "@/features/facebook/types"
import { getImages } from "@/features/marketing/facebook-asset/services/facebook-image.service"
import { FACEBOOK_IMAGES_KEY } from "@/lib/constants"
import {
  useFacebookInfiniteQuery,
  createEmptyInfinite,
  createQueryKey,
} from "./infinite-query-utils"

export function useFacebookImagesInfiniteQuery(params: Partial<FacebookRequestDto>) {
  const emptyInfinite = createEmptyInfinite<FacebookResponse<FacebookAdImage>, string | undefined>()
  const queryKey = createQueryKey(FACEBOOK_IMAGES_KEY, params)
  const isReady = Boolean(params.accountId)

  return useFacebookInfiniteQuery<FacebookResponse<FacebookAdImage>, Partial<FacebookRequestDto>>({
    queryKey,
    queryFn: ({ after }) => getImages({ ...params, after }),
    isReady,
    params,
    emptyInfinite,
  })
}
