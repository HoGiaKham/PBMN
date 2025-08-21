
/** Mục tiêu chiến dịch */
export enum CampaignObjective {
  OUTCOME_AWARENESS = 'OUTCOME_AWARENESS',
  OUTCOME_TRAFFIC = 'OUTCOME_TRAFFIC',
  OUTCOME_ENGAGEMENT = 'OUTCOME_ENGAGEMENT',
  OUTCOME_LEADS = 'OUTCOME_LEADS',
  OUTCOME_APP_PROMOTION = 'OUTCOME_APP_PROMOTION',
  OUTCOME_SALES = 'OUTCOME_SALES',
}

export const OUTCOME_LABELS = {
  OUTCOME_TRAFFIC: 'Lưu lượng truy cập',
  OUTCOME_ENGAGEMENT: 'Lượt tương tác',
  OUTCOME_AWARENESS: 'Mức độ nhận biết',
  OUTCOME_LEADS: 'Khách hàng tiềm năng',
  OUTCOME_APP_PROMOTION: 'Quảng cáo ứng dụng',
  OUTCOME_SALES: 'Doanh số',
} satisfies Record<CampaignObjective, string>

export const OBJECTIVE_OPTIONS = (
  Object.entries(OUTCOME_LABELS) as [CampaignObjective, string][]
).map(([value, label]) => ({ value, label }))