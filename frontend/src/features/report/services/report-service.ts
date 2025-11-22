import { httpRequest } from "@/lib/server"
import { HttpResult } from "@/lib/shared/types"
import { AdSpendChannelReportResponse, AdSpendDashboardData, AdSpendReportRequest, AdSpendReportResponse } from "../types/AdSpend.type"


export async function getAdSpendDashboard(payload: AdSpendReportRequest): Promise<AdSpendDashboardData> {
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
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate.toLocaleDateString("sv-SE"),
    toDate: payload.toDate.toLocaleDateString("sv-SE"),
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
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate.toLocaleDateString("sv-SE"),
    toDate: payload.toDate.toLocaleDateString("sv-SE"),
  }

  if (payload.userIds && payload.userIds.length > 0) {
    body.userIds = payload.userIds
  }

  if (payload.adChannelIds && payload.adChannelIds.length > 0) {
    body.adChannelIds = payload.adChannelIds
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
  const body: Record<string, unknown> = {
    fromDate: payload.fromDate.toLocaleDateString("sv-SE"),
    toDate: payload.toDate.toLocaleDateString("sv-SE"),
  }

  if (payload.userIds && payload.userIds.length > 0) {
    body.userIds = payload.userIds
  }

  if (payload.adChannelIds && payload.adChannelIds.length > 0) {
    body.adChannelIds = payload.adChannelIds
  }

  return httpRequest("/report/ad-spend/daily-revenue", {
    method: "POST",
    body,
  })
}