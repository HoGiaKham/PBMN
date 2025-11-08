import { httpRequest } from "@/lib/server"

export interface UserSpendSummary {
  userId: number
  fullName: string
  totalSpend: number
}

export interface AccountSpendDetail {
  accountId: number
  accountName: string
  accountProviderId: string
  totalSpend: number
}

export interface UserSpendDetail {
  userId: number
  fullName: string
  totalSpend: number
  accounts: AccountSpendDetail[]
}

export interface DailySpend {
  date: string
  spend: number
}

export interface UserSpendSummaryWithDaily {
  userId: number
  fullName: string
  totalSpend: number
  dailySpend: DailySpend[]
}

export interface AccountSpendDetailWithDaily {
  accountId: number
  accountName: string
  accountProviderId: string
  totalSpend: number
  dailySpend: DailySpend[]
}

export interface UserSpendDetailWithDaily {
  userId: number
  fullName: string
  totalSpend: number
  accounts: AccountSpendDetailWithDaily[]
}

export interface UserSpendDetailWithDailyResponse {
  success: boolean
  data: UserSpendDetailWithDaily | null
  message?: string
}

export interface AdSpendReportUser extends UserSpendSummaryWithDaily {
  accounts?: AccountSpendDetailWithDaily[]
  adChannelIds: number[]
}

export interface AdSpendReportResponse {
  range: {
    fromDate: string
    toDate: string
  }
  totals: DailySpend[]
  users: AdSpendReportUser[]
}

export interface AdSpendReportRequest {
  fromDate: Date
  toDate: Date
  userIds?: number[]
  adChannelIds?: number[]
  withDetail?: boolean
}

export interface AdSpendChannelSummary {
  adChannelId: number
  userId: number
  userFullName: string
  adChannelName: string
  adProviderId: string
  totalSpend: number
  dailySpend: DailySpend[]
}

export interface AdSpendChannelReportResponse {
  range: {
    fromDate: string
    toDate: string
  }
  totals: DailySpend[]
  adChannels: AdSpendChannelSummary[]
}

export interface AdSpendDashboardData {
  today: number
  yesterday: number
  thisWeek: number
  previousWeek: number
  thisMonth: number
  previousMonth: number
}

export async function getAdSpendDashboard(payload: AdSpendReportRequest): Promise<AdSpendDashboardData> {
  return httpRequest("/report/ad-spend/dashboard", {
    method: "POST",
    body: payload,
  })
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
    fromDate: payload.fromDate.toISOString().split("T")[0],
    toDate: payload.toDate.toISOString().split("T")[0],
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
