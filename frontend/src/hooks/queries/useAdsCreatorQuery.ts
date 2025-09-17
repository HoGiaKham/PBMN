import { getBatch, getBatches } from "@/features/marketing/ads-creator/services/ads-creator.service"
import { AdBatch } from "@/features/marketing/ads-creator/types"
import { AD_BATCHES_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

/**
 * Hook lấy chi tiết 1 batch theo id
 */
export function useAdBatchQuery(batchId?: number): UseQueryResult<AdBatch, Error> {
  return useQuery<AdBatch, Error>({
    queryKey: [AD_BATCHES_KEY, batchId],
    queryFn: () => getBatch(batchId as number),
    enabled: !!batchId, // chỉ chạy khi có batchId
    ...queryClientParams,
  })
}

/**
 * Hook lấy danh sách batches có phân trang
 */
export function useAdBatchesQuery(
  page = 1,
  limit = 20,
): UseQueryResult<PaginatedResult<AdBatch>, Error> {
  return useQuery<PaginatedResult<AdBatch>, Error>({
    queryKey: [AD_BATCHES_KEY, page, limit],
    queryFn: () => getBatches({ page, limit }),
    ...queryClientParams,
  })
}
