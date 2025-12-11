import {
  getTelesalesTaskById,
  searchTelesalesTasks,
} from "@/features/telesales/services/telesales-task.service"
import type { SearchTelesalesTaskDto, TelesalesTask } from "@/features/telesales/types"
import { TELESALES_TASKS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

/**
 * Hook search tasks với các filter
 */
export function useTelesalesTasksQuery(
  params?: SearchTelesalesTaskDto,
): UseQueryResult<PaginatedResult<TelesalesTask>, Error> {
  return useQuery<PaginatedResult<TelesalesTask>, Error>({
    queryKey: [TELESALES_TASKS_KEY, params],
    queryFn: () => searchTelesalesTasks(params),
    ...queryClientParams,
  })
}

/**
 * Hook lấy chi tiết task theo ID
 */
export function useTelesalesTaskQuery(id?: string): UseQueryResult<TelesalesTask, Error> {
  return useQuery<TelesalesTask, Error>({
    queryKey: [TELESALES_TASKS_KEY, id],
    queryFn: () => getTelesalesTaskById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}
