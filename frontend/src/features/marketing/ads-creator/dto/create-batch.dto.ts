import { PageWelcomeMessage } from "../../facebook-page-welcome-message/types"
import { TemplateCampaign } from "../../template-campaign/types"

export interface AdCreatorGlobalConfig {
  message: string
  title: string
  linkDescription: string 
  timeStart?: Date
  templateCampaign?: TemplateCampaign
  pageWelcomeMessage?: PageWelcomeMessage
}

export interface CreateAdsBatchDto {
  items: AdBatchItem[]

  globalConfig: AdCreatorGlobalConfig

  accountId: number

  providerAccountId: string

  adChannelId: number

  providerAdChannelId: string
}

export interface AdBatchItem {
  media?: AdBatchItemMedia
  image?: AdBatchItemMedia
  message?: string
  title?: string
  linkDescription?: string
  useGlobal: boolean
  timeStart?: Date
}

export interface AdBatchItemMedia {
  url: string
  sessionId: string
  size: number
  [key: string]: any
}
