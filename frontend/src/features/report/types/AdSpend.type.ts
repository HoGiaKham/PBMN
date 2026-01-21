export interface UserSpendSummary {
  userId: number
  fullName: string
  totalSpend: number
}

export interface AccountSpendDetail {
  accountId: string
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
  accountId: string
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
  fromDate: string
  toDate: string
  userIds?: number[]
  adChannelIds?: number[]
  withDetail?: boolean
  flowId?: string
  groupId?: string
  userId?: string
}

export interface AdSpendChannelSummary {
  adChannelId: string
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
