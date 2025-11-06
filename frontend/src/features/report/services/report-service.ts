import { buildQueryParams, httpRequest } from "@/lib/server"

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

/**
 * Lấy danh sách users với tổng spend (summary mode)
 */
export async function getUserSpendSummary(): Promise<UserSpendSummary[]> {
  return httpRequest("/report/user-spend?mode=summary", { method: "GET" })
}

/**
 * Lấy chi tiết spend của 1 user với breakdown theo account
 */
export async function getUserSpendDetail(userId: number): Promise<UserSpendDetail | null> {
  const query = buildQueryParams({ mode: "detail", userId })
  return httpRequest(`/report/user-spend`, { method: "GET", query })
}

/**
 * Lấy danh sách users với tổng spend và breakdown theo ngày
 */
export async function getUserSpendDaily(
  fromDate: Date,
  toDate: Date,
  adChannelIds?: number[],
): Promise<UserSpendSummaryWithDaily[]> {
  const params: Record<string, any> = {
    fromDate: fromDate.toISOString().split("T")[0],
    toDate: toDate.toISOString().split("T")[0],
  }
  if (adChannelIds && adChannelIds.length > 0) {
    params.adChannelIds = adChannelIds.join(",")
  }
  const query = buildQueryParams(params)
  return httpRequest("/report/user-spend/daily", { method: "GET", query })
}

/**
 * Lấy chi tiết spend của 1 user với breakdown theo account và ngày
 */
export async function getUserSpendDailyDetail(
  userId: number,
  fromDate: Date,
  toDate: Date,
  adChannelIds?: number[],
): Promise<UserSpendDetailWithDaily | null> {
  const params: Record<string, any> = {
    userId,
    fromDate: fromDate.toISOString().split("T")[0],
    toDate: toDate.toISOString().split("T")[0],
  }
  if (adChannelIds && adChannelIds.length > 0) {
    params.adChannelIds = adChannelIds.join(",")
  }
  const query = buildQueryParams(params)
  const response: UserSpendDetailWithDailyResponse = await httpRequest(
    "/report/user-spend/daily/detail",
    { method: "GET", query },
  )
  return response.data
}
