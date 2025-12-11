import type { FilterColumnRequestDto } from "@/features/table-config/dto/filter-column-request.dto"
import { getColumns } from "@/features/table-config/services/column-service"
import type { ColumnDef } from "@/features/table-config/types"
import { COLUMNS_KEY } from "@/lib/constants"
import type { PaginatedResult } from "@/lib/shared/types"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

/**
 * Hook lấy danh sách columns (có phân trang & filter).
 *
 * @example
 * const { data, isLoading } = useColumnsQuery({ page: 1, limit: 20 });
 */
export function useColumnsQuery(
  params: FilterColumnRequestDto,
): UseQueryResult<PaginatedResult<ColumnDef>, Error> {
  return useQuery({
    queryKey: [COLUMNS_KEY, params],
    queryFn: () => getColumns(params),
    staleTime: 1000 * 60 * 5, // cache 5 phút
    retry: 1,
    refetchOnWindowFocus: false,
  })
}
