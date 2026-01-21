import type { Order } from "@/features/orders/types/order.types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type {
  SearchTelesalesTaskDto,
  TaskStatistics,
  TelesalesTask,
  TelesalesTaskLog,
  TelesalesUserSettings,
} from "../types"

/**
 * Search tasks với các filter
 */
export async function searchTelesalesTasks(
  params?: SearchTelesalesTaskDto,
): Promise<PaginatedResult<TelesalesTask>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales", { method: "GET", query })
}

/**
 * Search tasks cho marketing page với filter theo adsUserId
 */
export async function searchTelesalesTasksByMarketing(
  params?: SearchTelesalesTaskDto,
): Promise<PaginatedResult<TelesalesTask>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales/marketing", { method: "GET", query })
}

/**
 * Lấy task theo ID
 */
export async function getTelesalesTaskById(id: string): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}`, { method: "GET" })
}

/**
 * Lấy settings cho user hiện tại (có cache)
 */
export async function getTelesalesUserSettings(
  skipProducts?: boolean,
): Promise<TelesalesUserSettings> {
  const query = skipProducts ? buildQueryParams({ skipProducts: "true" }) : undefined
  return httpRequest("/telesales/settings", { method: "GET", query })
}

/**
 * Lấy channels và flow_data của user hiện tại (cho marketing page)
 */
export async function getUserChannelsAndFlowData(): Promise<{
  channels: Array<{
    channelId: string
    providerId: string
    providerName: string
    flowId?: string
    flowName?: string
  }>
  flowData: Array<{
    id: string
    name?: string | null
    type: string
    flowId?: string
    flowName?: string
    isActive: boolean
    approveStatus: string
    metadata?: Record<string, any> | null
  }>
}> {
  return httpRequest("/telesales/marketing/channels-and-flow-data", { method: "GET" })
}

/**
 * Lấy thống kê số lượng task theo status
 */
export async function getTaskStatistics(): Promise<TaskStatistics> {
  return httpRequest("/telesales/statistics", { method: "GET" })
}

/**
 * Cập nhật thông tin task (ví dụ đổi người phụ trách, cập nhật tên khách hàng, số điện thoại)
 */
export async function updateTelesalesTask(
  id: string,
  payload: Partial<
    Pick<
      TelesalesTask,
      | "assignedUserId"
      | "groupUserId"
      | "statusId"
      | "metadata"
      | "flowId"
      | "customerName"
      | "phone"
      | "adsUserId"
    >
  >,
): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}`, {
    method: "PUT",
    body: payload,
  })
}

/**
 * Cập nhật trạng thái của task theo workflow activity
 */
export async function updateTaskStatus(
  id: string,
  payload: { activityId: string; description?: string },
): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}/status`, {
    method: "PUT",
    body: payload,
  })
}

/**
 * Thêm ghi chú mới cho task
 */
export async function addTelesalesTaskNote(id: string, content: string): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}/note`, {
    method: "PUT",
    body: { content },
  })
}

/**
 * Lấy lịch sử xử lý của task
 */
export async function getTaskLogs(taskId: string): Promise<TelesalesTaskLog[]> {
  return httpRequest(`/telesales/${taskId}/logs`, { method: "GET" })
}

/**
 * Lấy hoạt động gần đây của user hiện tại
 */
export async function getUserRecentActivities(limit?: number): Promise<TelesalesTaskLog[]> {
  const query = limit ? buildQueryParams({ limit }) : undefined
  return httpRequest("/telesales/recent-activities", { method: "GET", query })
}

/**
 * Tạo task mới
 */
export async function createTelesalesTask(payload: {
  phone: string
  customerName?: string
  assignedUserId?: string
  assignedByUserId?: string
  groupUserId?: string
  sourceType?: string
  note?: string
  channelId?: string
  sourceId?: string
  providerId?: string
  providerName?: string
  adsUserId?: string
}): Promise<TelesalesTask> {
  return httpRequest("/telesales", {
    method: "POST",
    body: payload,
  })
}

/**
 * Lấy danh sách channels và sources theo flowId
 */
export async function getFlowDataSource(flowId: string): Promise<{
  channels: Array<{
    channelId: string
    providerId: string
    providerName: string
  }>
  sources: Array<{
    id: string
    userId?: string
    name: string
    type: string
    isActive: boolean
    approveStatus: string
    metadata: Record<string, any> | null
  }>
}> {
  return httpRequest(`/telesales-flow-assignments/${flowId}/data-source`, {
    method: "GET",
  })
}

/**
 * Tra cứu customer, tasks và orders
 */
export async function lookupCustomerAndTasks(params: {
  customerId?: string
  psid?: string
  conversationId?: string
  phones?: Array<{ international: string; national: string; raw: string }>
}): Promise<{
  customerById: any | null
  customerBySearch: any | null
  isSameCustomer: boolean
  tasks: TelesalesTask[]
  ordersById: Order[]
  ordersBySearch: Order[]
  ordersLookup: Order[]
}> {
  return httpRequest("/telesales/lookup-customer", { method: "POST", body: params })
}

/**
 * Thực thi scheduled action ngay lập tức
 */
export async function executeScheduledActionImmediately(
  taskId: string,
  jobId: string,
): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${taskId}/execute-scheduled-action`, {
    method: "POST",
    body: { jobId },
  })
}

/**
 * Reschedule scheduled action với delay mới
 */
export async function rescheduleScheduledAction(
  taskId: string,
  jobId: string,
  delayMs: number,
): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${taskId}/reschedule-scheduled-action`, {
    method: "POST",
    body: { jobId, delayMs },
  })
}

/**
 * Back về trạng thái trước đó
 */
export async function revertToPreviousStatus(taskId: string): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${taskId}/revert-status`, {
    method: "POST",
  })
}

/**
 * Xóa nhiều tasks cùng lúc
 */
export async function deleteTelesalesTasks(
  taskIds: string[],
): Promise<{
  success: boolean
  message: string
  data: { deletedCount: number; taskIds: string[] }
}> {
  return httpRequest("/telesales/batch/delete", {
    method: "POST",
    body: { taskIds },
  })
}

/**
 * Update telesales task by order
 */
export async function updateTelesalesTaskByOrder(orderId: string): Promise<HttpResult> {
  return httpRequest("/telesales/update-by-order", {
    method: "POST",
    body: { orderId },
  })
}
