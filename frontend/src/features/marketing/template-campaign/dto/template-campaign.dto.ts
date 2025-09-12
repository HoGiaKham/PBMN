// DTO định nghĩa (có thể tách ra file riêng)
export interface TemplateCampaignDto {
  id?: number
  name: string
  config: {
    campaign: Record<string, any>
    adset: Record<string, any>
    ad: Record<string, any>
  }
}
