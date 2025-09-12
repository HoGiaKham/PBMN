export interface TemplateCampaign {
  id: number
  userId: number
  name: string
  config: {
    campaign: Record<string, any>
    adset: Record<string, any>
    ad: Record<string, any>
  }
  createdAt: string
  updatedAt: string
}
