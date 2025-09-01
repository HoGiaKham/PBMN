import { FilterColumnRequestDto } from "@/features/table-config/dto/filter-column-request.dto"
import { getColumnGroups, getColumns } from "@/features/table-config/services/column-service"
import { ColumnDef, ColumnGroup } from "@/features/table-config/types"
import { COLUMN_GROUPS_KEY, COLUMNS_KEY } from "@/lib/constants"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

/**
 * Hook lấy danh sách columns (có phân trang & filter).
 *
 * @example
 * const { data, isLoading } = useColumnsQuery({ page: 1, limit: 20 });
 */
export function useColumnsQuery(
  params: FilterColumnRequestDto,
): UseQueryResult<{ data: ColumnDef[]; page: number; limit: number; total: number }, Error> {
  return useQuery({
    queryKey: [COLUMNS_KEY, params],
    queryFn: () => getColumns(params),
    staleTime: 1000 * 60 * 5, // cache 5 phút
    retry: 1,
    refetchOnWindowFocus: false,
  })
}

/**
 * Hook lấy danh sách column groups.
 *
 * @example
 * const { data: groups } = useColumnGroupsQuery();
 */
export function useColumnGroupsQuery(): UseQueryResult<ColumnGroup[], Error> {
  return useQuery({
    queryKey: [COLUMN_GROUPS_KEY],
    queryFn: () => getColumnGroups(),
    staleTime: 1000 * 60 * 10, // cache 10 phút
    retry: 1,
    refetchOnWindowFocus: false,
  })
}
