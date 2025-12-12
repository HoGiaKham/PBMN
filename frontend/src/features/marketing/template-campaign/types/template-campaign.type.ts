import type { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface TemplateCampaign extends IdentifiableEntity, TimestampedEntity {
  userId: string
  name: string
  config: {
    campaign: FacebookCampaign
    adset: FacebookAdset
    ad: FacebookAd
  }
}
