import { useQuery, UseQueryResult } from "@tanstack/react-query"
import { TelesalesTask, SearchTelesalesTaskDto } from "@/features/telesales/types"
import { searchTelesalesTasks, getTelesalesTaskById } from "@/features/telesales/services/telesales-task.service"
import { PaginatedResult } from "@/lib/shared/types"
import { queryClientParams } from "@/lib/server"

const TELESALES_TASKS_KEY = "telesales-tasks"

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
export function useTelesalesTaskQuery(
  id?: string,
): UseQueryResult<TelesalesTask, Error> {
  return useQuery<TelesalesTask, Error>({
    queryKey: [TELESALES_TASKS_KEY, id],
    queryFn: () => getTelesalesTaskById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}

