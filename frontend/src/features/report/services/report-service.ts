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

export async function getAdSpendReport(
  payload: AdSpendReportRequest,
): Promise<AdSpendReportResponse> {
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

  if (payload.withDetail !== undefined) {
    body.withDetail = payload.withDetail
  }

  return httpRequest("/report/ad-spend", {
    method: "POST",
    body,
  })
}
