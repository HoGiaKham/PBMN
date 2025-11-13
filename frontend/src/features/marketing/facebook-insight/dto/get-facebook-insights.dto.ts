export type InsightLevel = "campaign" | "adset" | "ad"

export interface GetFacebookInsightsParams {
  internalAccountId: string
  accountId: string // 'act_...' hoặc id số
  level: InsightLevel
  since: string // YYYY-MM-DD
  until: string // YYYY-MM-DD
  fields?: string[]
  breakdowns?: string[]
  filtering?: Record<string, any>[]
  campaign_ids?: string[]
  adset_ids?: string[]
  ad_ids?: string[]
  time_increment?: string // '1' | '7' | 'monthly' | 'all_days'
  limit?: number
  after?: string
  before?: string
}
