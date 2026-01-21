import { formatLocalDateTime, httpRequest } from "@/lib/server"
import type { HttpResult } from "@/lib/shared/types"
import {
  type AdSpendChannelReportResponse,
  type AdSpendDashboardData,
  type AdSpendReportRequest,
  type AdSpendReportResponse,
} from "../types/AdSpend.type"
import {
  type UserChatStatisticRequest,
  type UserChatStatisticResponse,
  type GetGroupsResponse,
  type GetChannelsResponse,
} from "../types/UserChatStatistic.type"
import {
  type TelesalesTaskStatisticRequest,
  type TelesalesTaskStatisticResponse,
} from "../types/TelesalesTaskStatistic.type"
import {
  type TaskPerformanceRequest,
  type TaskPerformanceResponse,
} from "../types/TaskPerformance.type"

export async function getAdSpendDashboard(
  payload: AdSpendReportRequest,
): Promise<AdSpendDashboardData> {
  return httpRequest("/report/ad-spend/dashboard", {
    method: "POST",
    body: payload,
  })
}

export async function updateAdSpendReport(): Promise<HttpResult> {
  return httpRequest("/report/ad-spend/update", { method: "POST" })
}

export async function getAdSpendReportByUser(
  payload: AdSpendReportRequest,
): Promise<AdSpendReportResponse> {
  // Dates are already formatted strings; pass through directly
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate,
    toDate: payload.toDate,
  }

  if (payload.userIds && payload.userIds.length > 0) {
    body.userIds = payload.userIds
  }

  if (payload.adChannelIds && payload.adChannelIds.length > 0) {
    body.adChannelIds = payload.adChannelIds
  }

  if (payload.withDetail !== undefined) {
    body.withDetail = payload.withDetail
  }

  return httpRequest("/report/ad-spend/users", {
    method: "POST",
    body,
  })
}

export async function getAdSpendReportByChannel(
  payload: AdSpendReportRequest,
): Promise<AdSpendChannelReportResponse> {
  // Dates are already formatted strings; pass through directly
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate,
    toDate: payload.toDate,
  }

  if (payload.userIds && payload.userIds.length > 0) {
    body.userIds = payload.userIds
  }

  if (payload.adChannelIds && payload.adChannelIds.length > 0) {
    body.adChannelIds = payload.adChannelIds
  }

  if (payload.withDetail !== undefined) {
    body.withDetail = payload.withDetail
  }

  return httpRequest("/report/ad-spend/channels", {
    method: "POST",
    body,
  })
}

export interface DailyRevenueData {
  date: string
  spend: number
  messaging: number
  initiateCheckout: number
  purchase: number
  newContactCount: number
  oldContactCount: number
  newOrderCount: number
  oldOrderCount: number
  newRevenue: number
  oldRevenue: number
  totalRevenue: number
}

export interface DailyRevenueResponse {
  range: {
    fromDate: string
    toDate: string
  }
  data: DailyRevenueData[]
}

export async function getDailyRevenueReport(
  payload: AdSpendReportRequest,
): Promise<DailyRevenueResponse> {
  // Payload đã được format sẵn (dates là string), chỉ cần truyền trực tiếp
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate,
    toDate: payload.toDate,
  }

  if (payload.userIds && payload.userIds.length > 0) {
    body.userIds = payload.userIds
  }

  if (payload.adChannelIds && payload.adChannelIds.length > 0) {
    body.adChannelIds = payload.adChannelIds
  }

  if (payload.flowId) {
    body.flowId = payload.flowId
  }

  return httpRequest("/report/ad-spend/daily-revenue", {
    method: "POST",
    body,
  })
}

export async function getUserChatStatistic(
  payload: UserChatStatisticRequest,
): Promise<UserChatStatisticResponse> {
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate.toISOString().split("T")[0],
    toDate: payload.toDate.toISOString().split("T")[0],
  }

  if (payload.groupId) {
    body.groupId = payload.groupId
  }

  if (payload.channelId) {
    body.channelId = payload.channelId
  }

  return httpRequest("/report/user-chat-statistic", {
    method: "POST",
    body,
  })
}

export async function getGroups(): Promise<GetGroupsResponse> {
  return httpRequest("/report/user-chat-statistic/groups", {
    method: "GET",
  })
}

export async function getChannels(groupId?: string): Promise<GetChannelsResponse> {
  const params = new URLSearchParams()
  if (groupId) {
    params.append("groupId", groupId)
  }

  const url = `/report/user-chat-statistic/channels${params.toString() ? `?${params.toString()}` : ""
    }`

  return httpRequest(url, {
    method: "GET",
  })
}

export async function getTelesalesTaskStatistic(
  payload: TelesalesTaskStatisticRequest,
): Promise<TelesalesTaskStatisticResponse> {
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate.toISOString().split("T")[0],
    toDate: payload.toDate.toISOString().split("T")[0],
  }

  if (payload.groupId) {
    body.groupId = payload.groupId
  }

  if (payload.flowId) {
    body.flowId = payload.flowId
  }

  return httpRequest("/report/sale/telesales-task", {
    method: "POST",
    body,
  })
}

export async function getTaskPerformance(
  payload: TaskPerformanceRequest,
): Promise<TaskPerformanceResponse> {
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate,
    toDate: payload.toDate,
  }

  if (payload.dateFilterType !== undefined) {
    body.dateFilterType = payload.dateFilterType
  }

  if (payload.orderStatus !== undefined) {
    body.orderStatus = payload.orderStatus
  }

  if (payload.revenueType !== undefined) {
    body.revenueType = payload.revenueType
  }

  if (payload.flowId !== undefined) {
    body.flowId = payload.flowId
  }

  if (payload.limit !== undefined) {
    body.limit = payload.limit
  }

  return httpRequest("/report/task-performance", {
    method: "POST",
    body,
  })
}

export async function getReportMarketing(
  payload: TaskPerformanceRequest,
): Promise<TaskPerformanceResponse> {
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate,
    toDate: payload.toDate,
  }

  if (payload.dateFilterType !== undefined) {
    body.dateFilterType = payload.dateFilterType
  }

  if (payload.orderStatus !== undefined) {
    body.orderStatus = payload.orderStatus
  }

  if (payload.revenueType !== undefined) {
    body.revenueType = payload.revenueType
  }

  if (payload.flowId !== undefined) {
    body.flowId = payload.flowId
  }

  if (payload.limit !== undefined) {
    body.limit = payload.limit
  }

  return httpRequest("/report/task-marketing", {
    method: "POST",
    body,
  })
}
