import { DevicePlatform } from "@/features/facebook/types"
import type { PageWelcomeMessage } from "../../facebook-page-welcome-message/types"
import type { TemplateCampaign } from "../../template-campaign/types"

export interface AdCreatorGlobalConfig {
  pageId?: string
  message: string
  title: string
  linkDescription: string
  timeStart?: Date
  templateCampaign?: TemplateCampaign
  pageWelcomeMessage?: PageWelcomeMessage
  enableRandomAge?: boolean
  ageMinFrom?: number
  ageMinTo?: number
  ageMaxFrom?: number
  ageMaxTo?: number
  enableRandomBudget?: boolean
  budgetFrom?: number
  budgetTo?: number
  genders?: number[]
  devicePlatform?: DevicePlatform
}

export interface CreateAdsBatchDto {
  items: AdBatchItem[]

  globalConfig: AdCreatorGlobalConfig

  accountId: string

  providerAccountId: string

  adChannelId: string

  providerAdChannelId: string
}

export interface AdBatchItem {
  media?: AdBatchItemMedia
  image?: AdBatchItemImage
  message?: string
  title?: string
  linkDescription?: string
  useGlobal: boolean
  timeStart?: Date
}

export interface AdBatchItemMedia {
  id: string
  url: string
  image: string
}

export interface AdBatchItemImage {
  url?: string
  hash?: string
}
