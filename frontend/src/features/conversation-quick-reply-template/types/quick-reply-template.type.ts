export interface TemplateMessage {
  id?: string
  text?: string
  attachmentUrl?: string
  attachmentType?: string
  attachmentName?: string
  attachmentMimeType?: string
  attachmentSize?: number
  order: number
  createdAt?: Date
  updatedAt?: Date
}

export interface QuickReplyTemplateTopic {
  id: string
  name: string
  color: string
  channelId: number
  createdBy?: number
  creator?: {
    id: number
    username: string
    fullName?: string
  }
  createdAt: string
  updatedAt: string
}

export interface QuickReplyTemplate {
  id: string
  channelId: number
  topicId?: string
  topic?: QuickReplyTemplateTopic
  isActive: boolean
  order: number
  createdBy?: number
  updatedBy?: number
  creator?: {
    id: number
    username: string
    fullName: string
  }
  updater?: {
    id: number
    username: string
    fullName: string
  }
  messages: TemplateMessage[]
  createdAt: Date
  updatedAt: Date
}
