import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import type { TelesalesTaskStatus } from "@/features/telesales/types"
import {
  getTelesalesTaskStatuses,
  getTelesalesTaskStatusById,
  getTelesalesTaskStatusByCode,
  getAllTelesalesTaskStatuses,
} from "@/features/telesales/services/telesales-task-status.service"
import type { PaginatedResult } from "@/lib/shared/types"
import type { GetTelesalesTaskStatusDto } from "@/features/telesales/types"
import { queryClientParams } from "@/lib/server"

const TELESALES_TASK_STATUS_KEY = "telesales-task-status"

/**
 * Hook lấy danh sách status với phân trang
 */
export function useTelesalesTaskStatusesQuery(
  params?: GetTelesalesTaskStatusDto,
): UseQueryResult<PaginatedResult<TelesalesTaskStatus>, Error> {
  return useQuery<PaginatedResult<TelesalesTaskStatus>, Error>({
    queryKey: [TELESALES_TASK_STATUS_KEY, params],
    queryFn: () => getTelesalesTaskStatuses(params),
    ...queryClientParams,
  })
}

/**
 * Hook lấy chi tiết status theo ID
 */
export function useTelesalesTaskStatusQuery(
  id?: string,
): UseQueryResult<TelesalesTaskStatus, Error> {
  return useQuery<TelesalesTaskStatus, Error>({
    queryKey: [TELESALES_TASK_STATUS_KEY, id],
    queryFn: () => getTelesalesTaskStatusById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}

/**
 * Hook lấy status theo code
 */
export function useTelesalesTaskStatusByCodeQuery(
  code?: string,
): UseQueryResult<TelesalesTaskStatus, Error> {
  return useQuery<TelesalesTaskStatus, Error>({
    queryKey: [TELESALES_TASK_STATUS_KEY, "code", code],
    queryFn: () => getTelesalesTaskStatusByCode(code as string),
    enabled: !!code,
    ...queryClientParams,
  })
}

/**
 * Hook lấy tất cả status (không phân trang) - dùng cho dropdown
 */
export function useAllTelesalesTaskStatusesQuery(
  isActive?: boolean,
): UseQueryResult<TelesalesTaskStatus[], Error> {
  return useQuery<TelesalesTaskStatus[], Error>({
    queryKey: [TELESALES_TASK_STATUS_KEY, "all", isActive],
    queryFn: () => getAllTelesalesTaskStatuses(isActive),
    ...queryClientParams,
  })
}
