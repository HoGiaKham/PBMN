export interface CreateAdsBatchDto {
  items: AdBatchItem[]

  accountId: number

  providerAccountId: string

  adChannelId: number

  providerAdChannelId: string

  templateCampaign?: any

  pageWelcomeMessage?: any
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
